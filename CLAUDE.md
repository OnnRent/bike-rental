# Bike Rental Marketplace — project context

Two-wheeler (bike & scooter) rental marketplace, India-first. Three apps: **User** (customer web/PWA), **Shop Owner** (vendor panel), **Super Admin** (internal console). This file is read by Claude Code at the start of every session — keep it accurate.

## Read these first
- `docs/stitch-prompts-mvp.md` — **the MVP spec.** Every screen (S-01…S-17 shop owner, U-01…U-13 user, A-01…A-08 super admin), every field, every flow. Treat it as the PRD; if something isn't in it, it isn't in the MVP.
- `docs/HLD.md` — architecture, data model, booking/availability mechanism, payments, scaling playbook. Rendered with diagrams: https://claude.ai/artifact/8SQEsmzd7BGdcC2UE6kjHh
- `docs/feature-inventory.md` — full post-MVP feature list (320 features) for later phases. Do not build from it unless asked.
- Design source: Google Stitch project (blue & white theme). Tokens are in Prompt 0 of the MVP spec — primary `#1A4BD1`, page `#EEF2F7`, cards `#FFFFFF`, radius 16/12 px, Inter.

## Stack (decided — do not substitute)
- **Frontend:** React 18 + TypeScript + Vite, Turborepo monorepo (`apps/user`, `apps/shop`, `apps/admin`, `packages/ui`, `packages/types`), React Router, TanStack Query, Zod schemas shared with the API. User app is a PWA.
- **API:** Node 20 + Express + TypeScript. Modular monolith: one folder per module (`auth`, `users`, `catalogue`, `fleet`, `booking`, `payments`, `rental`, `tracking`, `analytics`, `admin`), each exposing only `index.ts`. Modules never import another module's models directly.
- **Database:** MongoDB 7 (Atlas replica set). Mongoose everywhere except the booking-availability update, which uses the native driver / a raw `findOneAndUpdate`. JSON-schema validation on every collection.
- **Cache / jobs:** Redis + BullMQ (SMS, webhook retry, hold expiry, rollups, image resize).
- **Storage:** S3 + CloudFront; presigned uploads; `sharp` worker.
- **Integrations:** Razorpay (Node SDK, hosted checkout, webhooks), MSG91 (Flow/template API) for OTP + transactional SMS, DigiLocker for Aadhaar + DL, Google Maps.

## Non-negotiable rules (from HLD)
1. **Double-booking is prevented by a single atomic `findOneAndUpdate` on `fleetVehicles`** — filter asserts no overlapping `bookedIntervals`, update `$push`es the new interval — inside a replica-set transaction together with the booking insert and the outbox insert. Never read-then-write. Never `save()` for this path. See HLD §4.
2. **Outbox pattern** for every domain event (`BookingHeld`, `BookingConfirmed`, `PickupDone`, `ReturnDone`…): insert into `outbox` in the same transaction; a relay enqueues BullMQ jobs.
3. **`shopId` on every tenant document, `locationId` on every city-scoped document.** Tenant scoping is injected by a Mongoose plugin from request context (`AsyncLocalStorage`); shop-owner requests never write `shopId` filters by hand. Compound indexes lead with `shopId`.
4. **Money is integer paise** (`amountPaise`), **time is UTC `Date`**. Format ₹ and IST only in React.
5. **Idempotency:** `Idempotency-Key` header on hold/pay/walk-in; Razorpay webhooks de-duplicated on `providerPaymentId`; the webhook (not the client callback) confirms a booking.
6. **Photos never pass through the API** — presigned PUT to S3, then post the key.
7. **PII:** never store the Aadhaar number (DigiLocker reference + last 4 only); DL number with client-side field-level encryption; KYC images in a private bucket served via short-lived presigned GETs.
8. Booking snapshots: copy `vehicleSnapshot` (model, plate, prices) and `userSnapshot` (name, phone) onto the booking at creation so later edits don't rewrite history.
9. `extraPayment` is always written on return, even at ₹0.

## Booking lifecycle
`hold` (10 min, expires via BullMQ job) → `confirmed` (payment captured / cash recorded) → `active` (pickup with OTP) → `completed` (return + extra payment). `hold → expired`, `confirmed → cancelled`. Only `hold | confirmed | active` keep an interval on the vehicle; other transitions `$pull` it. Every transition appends to `booking.events`.

## Roles & auth
Phone + OTP for all three roles (6 digits, 5-min TTL, hashed in Redis, 5 attempts, 3 sends / 10 min per phone). JWT 15 min + refresh rotation; claims carry `role` (`user | shop_owner | admin`) and `shopId` for shop owners. One Express middleware enforces role + tenant.

## Conventions
- TypeScript strict; ESLint + Prettier; Vitest for unit, Supertest for API, Playwright for E2E of the seven MVP flows.
- Validate every request body with Zod; export the schemas from `packages/types` for the front ends.
- Collection and field names are camelCase (`fleetVehicles`, `pricePerDay`); IDs are ObjectId; timestamps `createdAt` / `updatedAt` on every document.
- Errors: `409` for availability conflicts, `422` for validation, `402` for payment-required states; error bodies `{ code, message, details? }`.
- Every list endpoint is paginated (`?cursor&limit`), sorted by an indexed field.
- Commit messages: conventional commits (`feat(booking): hold endpoint`).
- Tests that log in as shop A must prove shop B's data is invisible on every list endpoint.

## Definition of done for an MVP screen
The screen matches its spec in `docs/stitch-prompts-mvp.md` (fields, states, buttons), works at 390 px and 1440 px, is wired to a real endpoint, and its flow step from Prompt F passes in Playwright.
