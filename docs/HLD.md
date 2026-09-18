# Bike Rental Platform — High-Level Design (MERN)

Architecture for the three-app MVP (User, Shop Owner, Super Admin) as specified in `stitch-prompts-mvp.md`, and the system-design techniques to apply — in order — as the platform grows from one city to hundreds of shops.

Rendered version with diagrams: https://claude.ai/artifact/8SQEsmzd7BGdcC2UE6kjHh

- Stack: **MongoDB · Express · React · Node** (TypeScript everywhere)
- Style: modular monolith → services
- Region: India (ap-south-1)

---

## 1. Scope & assumptions

**User** — phone + OTP login; profile with DigiLocker (Aadhaar + DL) or verify-at-shop; search by location + pickup/drop-off date-time; results show price and next-available time; summary (coupon, helmets) → Razorpay → confirmation with pickup OTP; my bookings, profile, contact, legal pages.

**Shop Owner** — phone + OTP login; fleet: pick vehicle from master list, set ₹/day and ₹/hour, remove; bookings by date/time, search by name/phone; detail with user, vehicle, live tracking; pickup (photos, start km, plate, verify user, OTP) and return (end km, extra payment always); walk-in manual booking with cash or online payment; revenue and utilization analytics.

**Super Admin** — locations, shops, shop-owner IDs; vehicle master list (photos + specs); all shop analytics filtered by date, location, shop; customer analytics with user details.

Sizing assumptions:
- Launch: 1 city, ~20 shops, ~300 vehicles, ~150 bookings/day.
- Year 2: 10 cities, ~500 shops, ~8,000 vehicles, ~5,000 bookings/day, 5× peaks on holiday weekends.
- Live tracking at MVP = rider's phone posts location every 15 s during an active rental; hardware trackers plug into the same pipeline later.
- Payments: Razorpay only; cash recorded by shop owner for walk-ins.

---

## 2. Architecture

Start as a **modular monolith**: one Express/Node deployable, strict module boundaries, one MongoDB replica set. Modules are the future service boundaries.

```mermaid
flowchart TB
  U[User web / PWA] --> GW
  S[Shop Owner web] --> GW
  A[Super Admin web] --> GW
  GW[API gateway / LB<br/>TLS · rate limit · JWT · idempotency-key] --> API
  subgraph API[Core API — Express + Node modular monolith, N stateless replicas]
    direction LR
    M1[Auth & OTP] --- M2[Users & KYC] --- M3[Catalogue] --- M4[Fleet & pricing]
    M5[Booking & availability] --- M6[Payments] --- M7[Rental ops] --- M8[Tracking · Analytics]
  end
  API --> DB[(MongoDB replica set)]
  API --> R[(Redis: OTP · cache · latest location)]
  API --> S3[(Object storage: photos, KYC docs)]
  API -->|outbox → jobs| Q[BullMQ on Redis]
  Q --> W[Workers: SMS · webhook retry · rollups · hold expiry · image resize]
  API <-->|webhooks| RZ[Razorpay]
  API --> SMS[SMS / OTP provider]
  API --> DL[DigiLocker]
  API --> MAPS[Maps / geocoding]
```

Modules talk through in-process interfaces + domain events in an `outbox` collection; no module reads another's collections. External providers sit behind adapter interfaces.

Why a monolith first: one process and one database for the hardest invariant (no two bookings overlap on one vehicle); one deploy/on-call/schema path while the team is small; React and Node share TypeScript types.

---

## 3. Data model (MongoDB collections)

Rules: **embed what is written once and read together** (pickup/return live inside the booking); **reference what changes independently** (users, vehicles, shops). Every tenant document has `shopId`; every city-scoped document has `locationId` — these are the partition keys in §10.

| Collection | Shape (key fields) | Indexes & notes |
|---|---|---|
| `locations` | `{ _id, name, city, geo: Point }` | |
| `shops` | `{ _id, locationId, name, address, geo: Point, phone, status, turnaroundMin }` | `2dsphere` on geo |
| `shopOwners` | `{ _id, shopId, phone, name }` | unique phone |
| `users` | `{ _id, phone, name, kyc: { status, method, verifiedBy, aadhaarRef, dlRefEnc, docKeys[] }, customerType, source }` | unique phone; Aadhaar number never stored |
| `vehicleModels` | `{ _id, brand, model, type, engineCc, transmission, year, photoKeys[] }` | master list; cached in Redis |
| `fleetVehicles` | `{ _id, shopId, locationId, modelId, plate, pricePerDay, pricePerHour, status, removedAt, bookedIntervals: [{ bookingId, start, end, kind }] }` | `{shopId,status}`; **the embedded interval list is the availability lock (§4)**; soft-delete on remove |
| `bookings` | `{ _id, shopId, locationId, userId, vehicleId, vehicleSnapshot{model,plate,pricePerDay,pricePerHour}, userSnapshot{name,phone}, start, end, status, source: online\|walkin, amountPaise, coupon, helmets, pickupOtpHash, expiresAt, pickup{…}, return{…}, extraPayment{…}, events[{type,at,actor,payload}] }` | `{shopId,start}`, `{shopId,status,createdAt}`, `{userId,start}`, `{vehicleId,start}`; snapshots freeze price/names at booking time |
| `payments` | `{ _id, bookingId, provider, providerOrderId, providerPaymentId, amountPaise, status, method: razorpay\|cash, idempotencyKey, collectedBy }` | unique providerPaymentId; unique idempotencyKey |
| `coupons` | `{ code, type, value, validFrom, validTo, shopId?, maxUses, used }` | unique code |
| `outbox` | `{ _id, type, payload, createdAt, publishedAt? }` | written in the same transaction as the state change |
| `trackingPoints` | `{ ts, meta: { bookingId, vehicleId }, lat, lng, speed }` | **time-series collection**, TTL 90 days |
| `searchMisses` | `{ locationId, start, end, type, at }` | feeds "turned-away bookings" |
| `customerFeedback` | `{ shopId, userId, bookingId, rating, complaintCategory }` | feeds admin customer analytics |
| `dailyShopMetrics` | `{ shopId, locationId, day, revenuePaise, rentals, extrasPaise, bikesAvailable, bikeDaysRented, turnedAway, … }` | materialised by aggregation `$merge` |
| Redis | `otp:{purpose}:{phone}` · `loc:{bookingId}` · `search:{locId}:{hourBucket}:{hash}` | TTL 5 min · 2 min · 30 s |

> Money as **integer paise**; time as BSON **Date (UTC)**; render ₹ and IST in React. Add **JSON-schema validation** to every collection from day one.

---

## 4. Availability & booking

MongoDB has no range-exclusion constraint. The invariant is enforced with the one guarantee it gives: **a single-document update is atomic**.

### Correctness: the vehicle document is the lock

```ts
// A = requested start, B = requested end (UTC Dates), already widened by the shop's turnaround buffer
const v = await FleetVehicle.findOneAndUpdate(
  {
    _id: vehicleId, status: 'active',
    bookedIntervals: { $not: { $elemMatch: { start: { $lt: B }, end: { $gt: A } } } }
  },
  { $push: { bookedIntervals: { bookingId, start: A, end: B, kind: 'hold' } } },
  { new: true, session }
);
if (!v) throw new Conflict('Vehicle just got booked for this period'); // → 409

await Booking.create([{ ...draft, status: 'hold', expiresAt: in10min }], { session });
await Outbox.create([{ type: 'BookingHeld', payload: { bookingId } }], { session });
await session.commitTransaction();
```

- Filter = overlap test `start < B AND end > A`. Two concurrent callers cannot both match.
- Keep the array small: a worker `$pull`s intervals once a booking is `completed`, `cancelled` or `expired`.
- Update + booking insert + outbox insert run in one **replica-set transaction** (Atlas or a 3-node set — never a standalone `mongod`).
- **Never** let Mongoose `save()` or a pre-hook turn this into read-then-write.
- Alternative: `vehicleSlots` with unique `{ vehicleId, slotStart }` at 1-hour granularity, `insertMany(ordered:false)` in a transaction, abort on `E11000`. Pick one; don't mix.

### Latency: hold before pay

```mermaid
sequenceDiagram
  participant C as User client
  participant API as Express API
  participant DB as MongoDB
  participant RZ as Razorpay
  C->>API: POST /bookings/hold (vehicle, period, Idempotency-Key)
  API->>DB: txn: findOneAndUpdate vehicle (no-overlap filter, $push) + insert hold + outbox
  DB-->>API: matched → ok | null → 409
  API->>RZ: create order(amount, bookingId)
  API-->>C: holdId + razorpay orderId
  C->>RZ: pays via checkout
  RZ->>API: webhook payment.captured (signature verified, idempotent on paymentId)
  API->>DB: txn: status=confirmed, interval kind=confirmed, pickup OTP, outbox BookingConfirmed
  Note over API,DB: BullMQ job every 60 s: holds past expiresAt → expired, $pull interval
```

### Search: "available from"

One `$geoNear`-ordered query on `fleetVehicles` for the location returns each vehicle with its `bookedIntervals`; the API filters overlaps in memory. No overlap → *Available*; otherwise show end of the last overlapping interval + turnaround buffer. Log zero-result searches to `searchMisses`.

### Booking states

`hold → confirmed → active → completed`; `hold → expired` (10 min); `confirmed → cancelled`. Only `hold`, `confirmed`, `active` keep an interval on the vehicle. Walk-in cash: `hold → confirmed` in one call. Transitions append to `booking.events`.

---

## 5. Payments

- **Idempotency everywhere**: `Idempotency-Key` on hold/pay; webhooks de-duplicated on `providerPaymentId`.
- **Webhook is the source of truth**; confirmation screen polls `GET /bookings/:id` until `confirmed`.
- **Signature verification** on every webhook; amount cross-checked against the order.
- **Cash** writes a `payments` doc with `method: 'cash'`, `collectedBy: shopOwnerId` — flows into analytics like online money.
- **Outbox**: same transaction inserts `BookingConfirmed` into `outbox`; a relay (change stream or 1-s poller) enqueues BullMQ jobs and marks published.
- **Reconciliation** nightly: Razorpay settlement vs `payments`; mismatches alert admin.

---

## 6. Pickup & return

- Photos never pass through the API: client gets a presigned PUT URL, uploads to S3, posts the key; `sharp` worker resizes.
- Pickup OTP generated at confirmation, stored hashed on the booking, shown to user, checked at pickup; single-use, 5 attempts.
- Manual verification sets `users.kyc.status: 'verified_at_shop'`, `verifiedBy`, doc keys — audit trail.
- `extraPayment` sub-document is mandatory on return even at ₹0. Pickup, return, extra payment are `$set` on the booking — one document, one read.

---

## 7. Live tracking

Rider phone → `POST /tracking/:bookingId` (batch) → BullMQ (Kafka later) → consumer writes to `trackingPoints` time-series collection **and** `SET loc:{bookingId}` in Redis (TTL 2 min). The shop owner's map reads only the Redis key (poll 10 s or Socket.io). Hardware trackers are a second producer keyed by vehicle.

---

## 8. Analytics

Never compute dashboards from live collections under load.

| Stage | Approach |
|---|---|
| 1 (≤50 shops) | BullMQ job runs aggregation (`$match` day → `$group` shopId → `$merge dailyShopMetrics`) on a secondary; "today" aggregated live for one shop |
| 2 (50–500) | Change streams (native CDC) → ClickHouse / BigQuery (or Atlas Data Federation); sub-second filters by date × location × shop × type |
| 3 (500+) | Semantic layer (dbt / Cube) so shop and admin dashboards share metric definitions; hourly pre-aggregates |

Data you must capture or the metrics can't exist: `searchMisses` (turned-away), `bookings.source`, `users.customerType` / `source`, per-model maintenance/insurance/depreciation defaults for gross margin.

---

## 9. API surface

| Area | Endpoints (REST, JSON, JWT with role claim) |
|---|---|
| Auth | `POST /auth/otp/send` · `POST /auth/otp/verify` → JWT (role: user / shop_owner / admin) · refresh |
| Users | `GET/PUT /me` · `POST /me/kyc/digilocker` · `POST /users/:id/verify` (shop owner at pickup) |
| Catalogue | `GET /vehicle-models` · `POST/PUT/DELETE /admin/vehicle-models` |
| Fleet | `GET /shops/:id/fleet` · `POST /shops/:id/fleet` · `DELETE /fleet/:id` |
| Search | `GET /search?lat&lng&from&to&type` → vehicles with price, total, availability / availableFrom |
| Booking | `POST /bookings/hold` · `POST /bookings/:id/pay` · `POST /bookings/walkin` · `GET /bookings?from&to&status&q` · `GET /bookings/:id` · `POST /bookings/:id/cancel` |
| Rental ops | `POST /bookings/:id/pickup` · `POST /bookings/:id/return` · `POST /bookings/:id/extra-payment` |
| Uploads | `POST /uploads/presign` → `{url, key}` |
| Tracking | `POST /tracking/:bookingId` · `GET /bookings/:id/location` |
| Payments | `POST /webhooks/razorpay` |
| Analytics | `GET /shops/:id/analytics/revenue\|utilization?range` · `GET /admin/analytics/revenue\|utilization\|customers?range&location&shop` |
| Admin | `/admin/locations` · `/admin/shops` · `/admin/shop-owners` · `/admin/users/:id` |

One Express middleware enforces roles: `shop_owner` tokens only reach documents with their `shopId`; `admin` passes explicit filters. Zod validates every body; schemas shared with React.

---

## 10. Scaling playbook

| Technique | Solves | Trigger | Stage |
|---|---|---|---|
| Stateless API + autoscale | throughput | p95 > 300 ms at peak | 1 |
| Driver pool sizing + Node cluster mode | connection storms | > 50 API pods | 1 |
| Secondary reads (`secondaryPreferred` for search/lists/analytics) | reads vs writes on primary | primary CPU > 60% from reads | 1 |
| Redis cache (models, shops, search 30 s TTL) | repeated searches at peak | search > 30% of DB load | 1 |
| CDN for resized photos | bandwidth | day 1 | 1 |
| BullMQ + outbox | async work, no lost events | day 1 | 1 |
| Rate limiting (phone, IP, token) | OTP abuse, scraping | day 1 | 1 |
| Redis availability index (sorted set of intervals per vehicle) | search over thousands of vehicles | search p95 > 500 ms | 2 |
| Atlas Search / OpenSearch | distance + filters + availability | > 10 cities | 2 |
| Change streams → ClickHouse/BigQuery | dashboards slowing OLTP | rollup > 30 min or admin filters > 3 s | 2 |
| Archive + TTL (Online Archive for bookings > 18 mo) | working-set size | bookings > 20 M docs | 2 |
| Service extraction: Tracking → Analytics → Payments → Booking | independent scaling/deploys | team > 2 squads | 2 |
| Kafka instead of BullMQ for events | replayable streams | > 5k events/s | 2 |
| Saga for booking ↔ payment | cross-service consistency | after Payments extraction | 2 |
| Feature flags + canary | ship to 5% of shops | > 100 shops | 2 |
| Sharding: key `{ locationId, _id }` on bookings & fleetVehicles | single-primary write ceiling | write IOPS saturated | 3 |
| Multi-region replica members (priority-0 in region B) | DR | contractual uptime / 100+ cities | 3 |
| BFF per client | payload shapes diverge | API versioning pain | 3 |

Nothing from stage 1 is thrown away: the outbox relay becomes the Kafka producer, `dailyShopMetrics` seeds ClickHouse, `locationId` becomes the shard key.

---

## 11. Multi-tenancy

Shared collections, shared DB, `shopId` on every tenant document.
- No row-level security in Mongo → a Mongoose plugin reads `shopId` from `AsyncLocalStorage` request context and injects it into every `find`/`update`/`aggregate` on tenant models.
- Compound indexes lead with `shopId`.
- Super admin uses a separate service layer that bypasses the plugin and always passes explicit filters.
- User side is queried by `userId` (not tenant-scoped).
- Integration tests: log in as shop A, assert zero of shop B's documents on every list endpoint.

---

## 12. Security & compliance

- OTP: 6 digits, 5-min TTL, hashed in Redis, 5 attempts, 3 sends/10 min per phone, per-IP cap.
- JWT 15 min + refresh rotation; role + `shopId` in claims; Helmet, CORS allow-list, express-rate-limit.
- KYC images in a private bucket, encrypted at rest, short-lived presigned GETs only during pickup.
- Aadhaar number never stored (DigiLocker reference + last 4). DL number via Client-Side Field Level Encryption. Retention: delete docs 12 months after last rental; consent captured at profile creation.
- Razorpay hosted checkout (no card data on our servers); webhook signature + replay protection.
- Secrets in a secrets manager; Mongoose `strictQuery`; Zod blocks NoSQL-injection shapes like `{ "$gt": "" }`.
- Audit log for admin actions and manual verifications.

---

## 13. Reliability & ops

- SLOs: search p95 < 400 ms; hold/pay p95 < 800 ms; webhook→confirmed < 5 s; 99.9% monthly.
- Structured logs with `requestId`, `shopId`, `bookingId`; RED metrics; OpenTelemetry tracing.
- Alerts: 409 hold-conflict spikes, webhook failures, OTP provider errors, hold-expiry lag, replication lag, oplog window, working set > RAM, BullMQ failed jobs.
- Atlas continuous backup + PITR; quarterly restore drill; S3 versioning on KYC bucket.
- Blue/green deploys; expand-then-contract schema changes with `schemaVersion` per document; `migrate-mongo` for rolling index builds.
- Degradation: second SMS provider; Redis down → holds still work (lock is on the vehicle doc); analytics down → last `dailyShopMetrics` with "stale" banner.

---

## 14. Stack & capacity

| Layer | Choice |
|---|---|
| Frontend | React 18 + TypeScript + Vite; Turborepo monorepo; shared `ui` package from the Stitch tokens; React Router; TanStack Query; PWA for User |
| API | Node 20 + Express + TypeScript; modules as folders with a public `index.ts`; Zod; Mongoose (native driver in the booking module) |
| Database | MongoDB 7 on Atlas (M10+ replica set, ap-south-1); JSON-schema validation; time-series for tracking |
| Cache/queue | Redis + BullMQ |
| Realtime | polling 10 s at MVP; Socket.io when needed |
| Storage | S3 + CloudFront; `sharp` worker |
| Analytics | `$merge` rollups → change streams → ClickHouse/BigQuery + Metabase |
| Infra | Docker; ECS Fargate or Kubernetes; Terraform; GitHub Actions |
| Integrations | Razorpay Node SDK, MSG91/Twilio, DigiLocker, Google Maps |

Year-2 back-of-envelope: 5k bookings/day (~7 GB/yr); 100k searches/day, peak ~50/s; tracking ~100 points/s sustained (~30 GB at 90-day TTL in time-series); ~30k photos/day (~1 TB/mo raw, resize + lifecycle to cold); ~15k OTP SMS/day; ~2 M API req/day, peak ~150 rps → 3–6 small Node replicas.

---

## 15. Open decisions

1. Turnaround buffer between rentals — per-shop setting, default 30 min.
2. Hold duration during payment — 10 min recommended.
3. Deposits (not in MVP) — use Razorpay card pre-auth when added.
4. Tracking source — phone-based depends on the rider keeping the app open; hardware trackers are the fallback.
5. Customer source/type capture — user self-report at profile creation vs shop owner tag at pickup.
6. Shop-specific vehicle photos — master-catalogue only at MVP.
7. Mongoose vs native driver in the booking module — the availability update must stay a single `findOneAndUpdate`.

**If only three things survive contact with the build:** the conditional `findOneAndUpdate` on the vehicle document as the booking lock (in a transaction), the `outbox` collection for events, and `shopId`/`locationId` on every tenant document.
