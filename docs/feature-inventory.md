# Feature inventory — full platform (post-MVP roadmap)

The MVP scope is defined in `stitch-prompts-mvp.md`. Everything below is the full feature list for later phases, grouped by role and category, with the page each feature lives on. Priorities are set on the live page: https://claude.ai/artifact/S2rXx2GQBbABMAJ2FeBTmM


## Customer

### Account & Onboarding
_Pages: Sign up / Login · Profile · KYC_

| Feature | Detail | Page |
|---|---|---|
| Sign up / login | Email, phone OTP, Google & Apple sign-in | Sign up / Login |
| Profile | Name, phone, photo, saved addresses, emergency contact | Profile |
| KYC upload | Driving licence + government ID, status pending / approved / rejected | KYC & documents |
| Automated KYC | OCR on licence, selfie liveness + face match, DigiLocker / Aadhaar | KYC & documents |
| Licence validity check | Verify against transport authority API (Vahan / Sarathi) | KYC & documents |
| Safety briefing | Mandatory helmet acknowledgement + short video before first ride | KYC & documents, Checkout |
| Account deletion & data export | Privacy-law compliant self-service | Profile |

### Discovery & Search
_Pages: Home · Search & map · Shop page · Bike detail_

| Feature | Detail | Page |
|---|---|---|
| Home page | City picker, featured shops, popular bikes, banners | Home |
| Browse by city / near me | GPS location, list + map view | Search & map |
| Search filters | Type, brand, price, dates, transmission, cc, helmet, delivery, EV | Search & map |
| Sort | Price, distance, rating, popularity | Search & map |
| Date-aware availability | Only show bikes free for chosen dates | Search & map |
| Shop page | Photos, address, timings, rating, reviews, full fleet | Shop page |
| Bike detail page | Photos, specs, price/day, deposit, km limit, fuel policy, calendar | Bike detail |
| Compare bikes | Side-by-side specs and price | Search & map |
| City & model landing pages | SEO pages per city and bike model, blog | City landing (SEO) |
| Tour packages | Bike + route + stay bundles in tourist regions | Search & map, Bike detail |

### Booking & Checkout
_Pages: Bike detail · Checkout · Confirmation_

| Feature | Detail | Page |
|---|---|---|
| Pickup / drop date-time picker | Live availability check, min/max duration | Bike detail, Checkout |
| Hourly rentals | Hourly pricing in addition to per-day | Bike detail, Checkout |
| Add-ons | Extra helmet, phone mount, rain cover, home delivery | Checkout |
| Price breakdown | Base × days, add-ons, taxes, deposit, platform fee, discount | Checkout |
| Coupon / promo code | Platform and shop-level codes | Checkout |
| Trip insurance / damage waiver | Optional cover that lowers deposit | Checkout |
| Instant book vs request | Shop chooses auto-accept or approval | Checkout, Confirmation |
| Booking confirmation | Booking ID, QR code, pickup instructions, add to calendar | Confirmation |
| Digital rental agreement | Auto-filled agreement with e-sign | Checkout, Booking detail |
| Guest checkout | Book with phone OTP, create account after | Checkout |
| Monthly / subscription plans | Long-term rentals with monthly billing | Bike detail, Checkout |

### Trip Lifecycle
_Pages: My bookings · Booking detail_

| Feature | Detail | Page |
|---|---|---|
| My bookings | Upcoming, active, past, cancelled | My bookings |
| Pre-ride condition photos | Both sides upload photos, odometer, fuel | Booking detail |
| Keyless pickup | Scan QR to unlock via smart lock, 24×7 pickup | Booking detail |
| Extend booking | If bike is free for the extra slot, pay difference | Booking detail |
| Cancel with refund policy | Tiered refund by cancellation time | Booking detail |
| Return & checkout | Return photos, extra charges, deposit release | Booking detail |
| Extra charges view | Late return, extra km, damage, fuel, challans with evidence | Booking detail |
| Share trip with trusted contact | Live location link for the ride | Booking detail |
| Invoice / receipt | Download GST invoice per booking | Booking detail |
| Rebook / repeat | One tap to book the same bike again | My bookings |

### Payments & Wallet
_Pages: Checkout · Wallet & refunds_

| Feature | Detail | Page |
|---|---|---|
| Payment methods | UPI, cards, wallets, net banking | Checkout |
| Security deposit as card hold | Pre-auth instead of charge, auto-release | Checkout |
| Wallet | Refunds and credits, use at checkout | Wallet & refunds |
| Refund tracking | Status and timeline per refund | Wallet & refunds |
| EMI / BNPL | For long rentals | Checkout |
| International cards & currency | For tourist markets | Checkout |
| Saved payment methods | Tokenised cards, default UPI | Wallet & refunds |

### Engagement & Loyalty
_Pages: Rewards & referrals · Favourites_

| Feature | Detail | Page |
|---|---|---|
| Ratings & reviews | Shop and bike ratings with photos | Booking detail, Shop page |
| Favourites | Save shops and bikes | Favourites |
| Notifications | Push, SMS, email, WhatsApp for booking events | Profile |
| Referral program | Double-sided rewards, influencer codes | Rewards & referrals |
| Loyalty tiers | Silver / Gold / Platinum with lower deposits, perks | Rewards & referrals |
| Gift cards | Buy and redeem | Rewards & referrals, Checkout |
| Abandoned checkout recovery | Reminder via push / WhatsApp | Checkout |

### Safety & Support
_Pages: Booking detail · Help centre · Support tickets_

| Feature | Detail | Page |
|---|---|---|
| SOS button | Shares live location with shop, emergency contact, roadside partner | Booking detail |
| Roadside assistance | Request breakdown help during rental | Booking detail |
| Chat with shop | Per-booking chat, masked phone numbers | Booking detail |
| Help centre & FAQs | Searchable articles | Help centre |
| Support tickets | Raise and track issues, attach photos | Support tickets |
| Support chatbot | Booking status, extension, FAQs; hands off to human | Help centre |
| Women-safety options | Verified female-staff pickup, trusted contact sharing | Checkout, Booking detail |

### Edge Cases & Special Bookings
_Pages: Booking detail · Checkout · Account_

| Feature | Detail | Page |
|---|---|---|
| Group / multi-bike booking | 2–5 bikes from one shop, rider per bike, one payment, per-bike QR | Checkout, Confirmation |
| Overdue handling | Reminders, late-fee notice, extend-now shortcut, grace period | Booking detail |
| No-show handling | Auto-cancel per policy after grace, fee, remainder refund | Booking detail |
| Early return | Recalculate per policy, refund difference | Booking detail |
| Accident report | Safety check, emergency call, photos, FIR upload, shared with shop & admin | Booking detail |
| Challan notice & pay / dispute | Fine details with evidence, pay link, dispute | Booking detail, Wallet & refunds |
| Dispute a charge | Pick charge, reason, photos, status timeline | Booking detail, Support tickets |
| Explore map tab | Nearby shops and bikes with price pins | Search & map |
| Pickup slot rules | Shop hours, minimum notice, buffer between rentals | Bike detail, Checkout |
| No availability suggestions | Nearby dates, nearby shops, other models | Search & map |
| Offers page | All coupons & bank offers, apply into checkout | Home, Checkout |
| Account extras | Change phone with OTP, language & currency, sessions/devices, data export | Profile |
| Corporate employee vs admin views | Book within policy; approvals, employee list, invoices | Corporate portal |


## Shop Owner

### Shop Onboarding
_Pages: Register shop · Dashboard_

| Feature | Detail | Page |
|---|---|---|
| Register shop | Name, address map pin, contact, timings, photos | Register shop |
| Business documents | GST, trade licence, rent-a-bike permit, bank details | Register shop |
| Approval status | Pending / approved / rejected with reasons | Register shop, Dashboard |
| Multiple branches | Owner → city → branch hierarchy | Branches |
| Vendor dashboard | Today's pickups, returns, revenue, alerts | Dashboard |

### Fleet Management
_Pages: Fleet list · Add / edit vehicle · Vehicle detail · Maintenance_

| Feature | Detail | Page |
|---|---|---|
| Add vehicle from catalogue | Pick brand → model → colour from the admin catalogue; official photos and specs auto-filled, owner cannot edit them | Add / edit vehicle |
| Owner fills only their details | Registration no., year, quantity, price/day & hour, slabs, deposit, km limit, fuel policy, add-ons | Add / edit vehicle |
| Optional own photos | Owner can add real photos of the actual bike after the official ones | Add / edit vehicle |
| Request a missing model | Submit brand / model / photo to super admin; track Pending / Added / Rejected | Add / edit vehicle |
| Listing preview | See the card and detail page exactly as customers will | Add / edit vehicle |
| Quantity per model | One record per physical bike with reg. no. (or model + count) | Add / edit vehicle, Fleet list |
| Vehicle status | Active, under maintenance, blocked dates | Fleet list, Vehicle detail & documents |
| Bulk import (CSV) | Upload many vehicles at once | Fleet list |
| Vehicle documents | RC, insurance, PUC, permit with expiry reminders and auto-block | Vehicle detail & documents |
| Maintenance log & schedule | By km or days, auto-block when due, service vendors, cost per bike | Maintenance |
| Relocate between branches | Move bikes based on demand | Fleet list, Branches |
| Fleet lifecycle & TCO | Procurement → active → depreciation → resale | Vehicle detail & documents, Analytics |
| EV fleet fields | Battery, range, charging / swap station management | Add / edit vehicle, Maintenance |

### Pricing & Availability
_Pages: Pricing rules · Availability calendar_

| Feature | Detail | Page |
|---|---|---|
| Price per day / hour | Base rates per vehicle | Add / edit vehicle, Pricing rules |
| Long-duration slabs | Weekly / monthly discounts (3+, 7+, 30+ days) | Pricing rules |
| Weekend & peak-season pricing | Date-range overrides | Pricing rules |
| Security deposit | Per vehicle or per category | Add / edit vehicle, Pricing rules |
| Rental rules | Km limit, extra-km rate, fuel policy, min/max duration, min age | Add / edit vehicle, Shop settings & policies |
| Availability calendar | Day / week view per bike, blocked dates | Availability calendar |
| Recommended pricing | Platform averages for similar bikes nearby | Pricing rules |
| Idle-bike discounts | Auto last-minute discount on idle inventory | Pricing rules |
| Bundles | Bike + helmet + insurance + fuel prepaid | Pricing rules |

### Booking Operations
_Pages: Bookings · Booking detail · Walk-in booking_

| Feature | Detail | Page |
|---|---|---|
| Booking list & calendar | Filter by status, bike, date | Bookings |
| Accept / reject requests | For manual-approval mode | Bookings, Booking detail · check-in / out |
| Check-in flow | Verify KYC, capture photos, odometer, fuel, hand over | Booking detail · check-in / out |
| Check-out flow | Return condition, extra charges, deposit release / deduct | Booking detail · check-in / out |
| No-show & late return | Mark and auto-charge | Booking detail · check-in / out |
| Walk-in / offline booking | Manual booking that blocks availability | Walk-in booking |
| Offline-first check-in | Works without network, syncs later | Booking detail · check-in / out |
| Field-ops tasks | Deliver, pickup, refuel, service tasks with proof photos | Bookings |
| Home delivery | On/off, radius, charges, route planning | Shop settings & policies, Bookings |

### Live Tracking (own fleet)
_Pages: Live fleet map · Alerts_

| Feature | Detail | Page |
|---|---|---|
| Live fleet map | All bikes with status: idle, on rent, overdue, service, offline | Live fleet map |
| Trip playback | Route history and speed graph per booking | Live fleet map, Booking detail · check-in / out |
| Geofence alerts | Left shop without booking, city boundary, no-go zones | Alerts |
| Overdue with live location | Alert plus current position | Alerts, Bookings |
| Remote immobilise / unlock | Via smart lock, with audit trail | Live fleet map, Booking detail · check-in / out |
| Auto odometer & fuel | Readings from telematics at check-in/out | Booking detail · check-in / out |
| Rider behaviour alerts | Overspeed, harsh braking, crash detection | Alerts |

### Earnings & Payouts
_Pages: Earnings · Payouts & invoices_

| Feature | Detail | Page |
|---|---|---|
| Earnings dashboard | Daily / weekly / monthly, commission, net | Earnings |
| Payout history & schedule | T+2, weekly; holds on disputed bookings | Payouts & invoices |
| Invoices & GST reports | Export for accounting | Payouts & invoices |
| Refund handling | Cancellations and adjustments | Bookings, Payouts & invoices |
| Vendor wallet | Adjustments, deductions, credits | Payouts & invoices |

### Shop Settings & Staff
_Pages: Shop settings · Staff · Coupons_

| Feature | Detail | Page |
|---|---|---|
| Cancellation policy | Pick from platform templates | Shop settings & policies |
| Auto-accept vs manual | Per shop or per bike | Shop settings & policies |
| Staff accounts | Front-desk / field roles with limited permissions | Staff |
| Shop-level coupons | Own promo codes | Coupons |
| Notification preferences | Which events, which channels | Shop settings & policies |
| White-label app | Own-branded app for large fleet owners | Shop settings & policies |

### Rental Analytics
_Pages: Rental analytics · Customer insights · Reports & exports_

| Feature | Detail | Page |
|---|---|---|
| Utilisation per bike | Rented days ÷ available days, idle time, most-rented models, average duration | Rental analytics |
| Idle inventory report | Bikes not moved in N days → reprice / relocate | Rental analytics |
| Booking trends | Bookings by day / week / month, weekday vs weekend, lead time before pickup | Rental analytics |
| Occupancy calendar heatmap | Which dates were full, which were empty — spot patterns | Rental analytics, Availability calendar |
| Model performance | Revenue, utilisation and rating per model / category | Rental analytics |
| Cancellations & no-shows | Rate, reasons, lost revenue, time-of-cancel | Rental analytics |
| Rental duration mix | Hourly / 1-day / weekend / weekly / monthly share | Rental analytics |
| Customer insights | New vs repeat, home city, age band, tourist vs local, top customers | Customer insights |
| Trip insights from GPS | Average km per rental, popular routes, out-of-city trips, fuel usage | Customer insights, Live fleet map |
| Reviews with reply | Rating trend, common complaint themes, respond to reviews | Reviews |
| Reports & exports | Scheduled email reports, CSV / PDF export, custom date ranges | Reports & exports |

### Revenue Growth Tools
_Pages: Revenue & pricing insights · Pricing rules · Coupons_

| Feature | Detail | Page |
|---|---|---|
| Revenue analytics | Revenue per bike / per day (RevPAB), ADR, take home after commission, trend vs last period | Revenue & pricing insights |
| Smart pricing recommendations | "Similar bikes nearby rent at ₹X" — accept in one tap, projected revenue impact | Revenue & pricing insights, Pricing rules |
| Demand forecast | Upcoming high-demand dates (holidays, events) so the shop can raise prices or add supply | Revenue & pricing insights, Dashboard |
| Benchmark vs area | Anonymised comparison: price, utilisation, rating vs nearby shops | Revenue & pricing insights |
| Missed revenue report | Searches for dates you had no availability, requests you rejected, bikes blocked too long | Revenue & pricing insights |
| Idle-bike discounts | Auto last-minute discount on idle inventory | Pricing rules |
| Bundles & add-on upsell | Bike + helmet + insurance + fuel; add-on attach rate and revenue | Pricing rules, Revenue & pricing insights |
| Coupon performance | Redemptions, revenue uplift, discount cost per coupon | Coupons, Revenue & pricing insights |
| Fleet mix recommendations | Which models to add or retire based on demand and margin | Revenue & pricing insights |
| Repeat-customer tools | Win-back offers for lapsed riders, loyalty nudges, birthday / anniversary codes | Customer insights, Coupons |
| Shop health score | Acceptance rate, response time, rating, compliance — with tips to improve ranking | Dashboard, Revenue & pricing insights |
| Revenue goals & alerts | Monthly target tracking, alert when behind pace or a bike under-performs | Dashboard, Revenue & pricing insights |

### Operations Edge Cases
_Pages: Bookings · Booking detail · Settings_

| Feature | Detail | Page |
|---|---|---|
| Setup checklist | Add first bike, bank details, policies, documents — progress on dashboard | Dashboard |
| Overdue & no-show lists | Live location, call rider, apply late fee, mark no-show, escalate | Bookings |
| Customer drawer | KYC, past rentals with this shop, risk score, notes, flag customer | Booking detail · check-in / out |
| Substitute bike at pickup | Swap unit of same model, upgrade, or cancel with refund | Booking detail · check-in / out |
| On-spot KYC | Upload ID at counter when rider unverified | Booking detail · check-in / out |
| Cash / POS payments | Record offline deposit or payment with receipt | Booking detail · check-in / out |
| Manual extend / cancel / reassign | On behalf of rider, with refund rules | Booking detail · check-in / out |
| Booking rules | Min notice, buffer time between rentals, shop hours & holidays, blackout dates | Shop settings & policies |
| Vacation mode | Pause shop, existing bookings honoured | Shop settings & policies |
| Add-on inventory | Helmet / mount / cover stock and low-stock warnings | Fleet list |
| Bank details verification | Penny-drop, change with OTP | Payouts & invoices |
| Pair tracker to bike | Scan IMEI, device status, battery, unpair | Vehicle detail & documents, Live fleet map |
| Shop preview & QR poster | See as customer, share link, printable QR | Shop settings & policies |
| Platform announcements & agreement re-accept | Inbox for broadcasts, new T&C modal | Dashboard |
| Offline mode | Banner, queued actions, sync status | Booking detail · check-in / out |
| Export CSV | Bookings and earnings by date range | Reports & exports |


## Super Admin

### Command Centre
_Pages: Command centre_

| Feature | Detail | Page |
|---|---|---|
| Live ops dashboard | Bikes on rent, revenue today, incidents, overdue, alerts feed | Command centre |
| City managers | Scoped access per city, zone-level P&L | Command centre, Roles & staff |
| Marketplace health | Supply vs demand per city, unmet searches | Command centre, Reports & analytics |

### Vendor Management
_Pages: Vendors · Vendor detail_

| Feature | Detail | Page |
|---|---|---|
| Approve / reject shops | Document review, request changes | Vendors, Vendor detail |
| Suspend / ban shops | With reason and audit | Vendor detail |
| Commission rates | Global or per shop / category | Pricing & commission, Vendor detail |
| Vendor quality score | Acceptance, cancellation, ratings, complaints, compliance → tiers | Vendors, Vendor detail |
| Search ranking controls | Boost verified shops, de-rank poor performers | Vendors, Pricing & commission |
| Verification badges | Verified / top-rated labels | Vendor detail |
| Login as shop | Support debugging, fully audited | Vendor detail |

### User & KYC Management
_Pages: Users · KYC queue_

| Feature | Detail | Page |
|---|---|---|
| User directory | Search, view bookings and complaints | Users |
| KYC review queue | Approve / reject licence & ID, OCR-assisted | KYC queue |
| Block users | Fraud, repeated damage, non-payment | Users |
| Rider risk score | Damages, late returns, fines → higher deposit or deny | Users, Fraud & risk |

### Bookings, Disputes & Incidents
_Pages: All bookings · Disputes & claims · Incidents_

| Feature | Detail | Page |
|---|---|---|
| All bookings | Cross-platform view with filters | All bookings |
| Force cancel / refund | Override with reason | All bookings |
| Dispute resolution | Damage claims, deposit disputes, evidence bundle, SLA | Disputes & claims |
| Incident management | Accidents, thefts, police cases — timeline and documents | Incidents |
| Theft & recovery workflow | Immobilise, share location, recovery ticket | Incidents, Live GPS map |
| Traffic fine (challan) management | Fetch by registration no., charge to rider, evidence | Disputes & claims, All bookings |

### GPS & Telematics Control
_Pages: Live GPS map · Trackers & devices · Geofences_

| Feature | Detail | Page |
|---|---|---|
| Platform-wide live map | All bikes, all vendors, status colour codes | Live GPS map |
| Tracker inventory | IMEI ↔ registration mapping, online/offline, battery | Trackers & devices |
| Geofence editor | Shop, city, state, no-go zones | Geofences |
| Alert rules | Overspeed threshold, tamper, tilt, ignition, offline | Geofences, Trackers & devices |
| Trip playback (any booking) | Route, speed, stops | Live GPS map, All bookings |
| Remote commands | Immobilise / unlock with approval and audit | Live GPS map |
| Device health & SLA | Signal-loss reports, tracker vendor SLAs | Trackers & devices |

### Finance & Settlements
_Pages: Finance dashboard · Payouts · Reconciliation_

| Feature | Detail | Page |
|---|---|---|
| Revenue dashboards | GMV, commission, take rate, by city | Finance dashboard |
| Payout management | Approve batches, failures, holds | Payouts |
| Reconciliation | Gateway settlement vs ledger, mismatch reports | Reconciliation |
| Ledger | Double-entry record for every transaction | Reconciliation |
| Tax reports | GST e-invoice, TDS on vendor payouts | Finance dashboard |
| Refund & chargeback queue | Approve, dispute, track | Payouts, Disputes & claims |

### Pricing & Promotions
_Pages: Pricing & commission · Coupons & campaigns_

| Feature | Detail | Page |
|---|---|---|
| Platform fees & deposit rules | Global configuration | Pricing & commission |
| Dynamic / surge pricing | By city, season, festival, event | Pricing & commission |
| Pricing guardrails | Min / max caps per category | Pricing & commission |
| Global coupons & campaigns | Segments, limits, attribution | Coupons & campaigns |
| Flash sales on idle inventory | Time-boxed discounts | Coupons & campaigns |
| Loyalty & referral configuration | Tiers, rewards, rules | Coupons & campaigns |

### Catalogue & Configuration
_Pages: Catalogue · Cities & zones · Policies · Feature flags_

| Feature | Detail | Page |
|---|---|---|
| Master vehicle catalogue | Brands, models, categories, full spec sheet per model — single source of truth for all shops | Catalogue & master data |
| Official photo library | Upload multiple angles per model, colour variants with swatches, cover image — shown on every shop's listing | Catalogue & master data |
| Publish / draft models | Control which models shops can pick; usage count per model | Catalogue & master data |
| Model request queue | Approve or reject models requested by shops, opens editor pre-filled | Catalogue & master data |
| Brand logos | Used in the customer brand row | Catalogue & master data |
| Cities & zones | Launch / pause cities, zone boundaries | Cities & zones |
| Policy templates | Cancellation, T&C, rental agreement | Policies & templates |
| KYC & age rules | Per city / category | Policies & templates |
| Feature flags & A/B tests | Per city or user segment | Feature flags & experiments |

### Content & Communication
_Pages: Banners & CMS · Notification templates_

| Feature | Detail | Page |
|---|---|---|
| Banners & featured shops | Home screen merchandising | Banners & CMS |
| CMS pages | About, help, policies, blog | Banners & CMS |
| Notification templates | SMS, email, push, WhatsApp | Notification templates |
| Broadcasts & segmented campaigns | To users or vendors | Notification templates, Coupons & campaigns |

### Trust, Safety & Fraud
_Pages: Fraud & risk_

| Feature | Detail | Page |
|---|---|---|
| Fraud rules | Velocity checks, device fingerprint, duplicate accounts | Fraud & risk |
| Shared blocklist | Across shops | Fraud & risk, Users |
| Payment fraud | 3DS, chargeback patterns | Fraud & risk |
| Safety case review | SOS events, accidents | Incidents, Fraud & risk |

### Insurance & Claims
_Pages: Insurance partners · Disputes & claims_

| Feature | Detail | Page |
|---|---|---|
| Insurance partner integration | Per-trip policies, pricing | Insurance partners |
| Claim workflow | Photos before/after with GPS + time, estimate, approval, deduction | Disputes & claims |
| AI damage detection | Compare check-in vs return photos | Disputes & claims |
| Bike downtime tracking | During accident / repair | Incidents |

### Support Desk
_Pages: Support desk_

| Feature | Detail | Page |
|---|---|---|
| Ticket queue | Omnichannel: chat, WhatsApp, call, email | Support desk |
| Priorities & SLAs | Accident > late return > general | Support desk |
| Canned responses | Templates, macros | Support desk |
| Call masking | Virtual numbers between rider and shop | Support desk |
| Auto-translate | For tourist users | Support desk |

### Marketplace Analytics
_Pages: Analytics hub · Growth & funnels · Report builder_

| Feature | Detail | Page |
|---|---|---|
| Standard reports | Bookings by city, cancellation rate, ratings, fraud flags | Analytics hub |
| Marketplace KPIs | GMV, bookings, take rate, active riders, active shops, fleet size — trend and targets | Analytics hub |
| City / zone comparison | Supply, demand, utilisation, revenue, rating per city | Analytics hub |
| Booking funnel | Search → bike view → checkout → paid, drop-off by step, device, city | Growth & funnels |
| Search & demand analysis | Unmet searches, dates with zero availability, most-searched models | Growth & funnels |
| Cohorts, LTV, churn | Rider retention by acquisition month / channel | Growth & funnels |
| Demand forecasting | Per city / date, holidays, events — feeds shop hints and surge | Analytics hub |
| Utilisation & idle heatmaps | By location and time | Analytics hub, Live GPS map |
| Predictive bike health | From telematics: battery, breakdowns, service due | Analytics hub, Trackers & devices |
| Custom report builder | Pick dimensions & metrics, save, schedule, export CSV / PDF | Report builder |
| BI dashboards | Role-scoped dashboards on the data warehouse (Metabase / Looker) | Analytics hub |

### Vendor Performance & Revenue Intelligence
_Pages: Vendor performance · Revenue intelligence_

| Feature | Detail | Page |
|---|---|---|
| Vendor leaderboard | Revenue, utilisation, rating, acceptance, cancellation per shop — rank and tier | Vendor performance |
| Vendor drill-down | One shop's bookings, revenue trend, fleet utilisation, complaints | Vendor performance, Vendor detail |
| Under-performing shop alerts | Falling utilisation, rising cancellations, stale pricing — trigger outreach | Vendor performance |
| Revenue intelligence | Revenue by city, category, duration, channel; commission earned; margin per booking | Revenue intelligence |
| Price elasticity analysis | How bookings respond to price by model and city; feeds guardrails and surge | Revenue intelligence, Pricing & commission |
| Supply gap finder | Cities / dates / models where demand exceeds supply — where to recruit shops | Revenue intelligence, Growth & funnels |
| Promotion ROI | Coupon and campaign uplift vs discount cost, incremental bookings | Revenue intelligence, Coupons & campaigns |
| Recommendations engine for shops | Generates the pricing, fleet-mix and demand hints shown in the vendor panel | Revenue intelligence |
| Vendor account management | Assign account managers, log outreach, track improvement plans | Vendor performance |
| Channel attribution | Organic, SEO landing pages, referrals, partners, paid — cost per booking | Growth & funnels |
| Scheduled & exportable reports | Email, CSV, to city managers and finance | Report builder |

### Admin Access & Audit
_Pages: Roles & staff · Audit log_

| Feature | Detail | Page |
|---|---|---|
| Admin sub-roles | Support, finance, ops, city manager | Roles & staff |
| Audit log | Who changed what, when | Audit log |
| Compliance exports | Data retention, regulator requests | Audit log |

### Operations Detail Pages
_Pages: Vendors · Users · All bookings · Incidents_

| Feature | Detail | Page |
|---|---|---|
| Vendor applications queue | Document viewer, checklist, approve / request changes / reject, SLA | Vendors |
| User detail page | Profile, KYC docs, bookings, payments, risk, notes, actions | Users |
| Booking detail (admin) | Timeline, payments & holds, telematics, photos, audited adjustments | All bookings |
| Refunds, adjustments & chargebacks | Manual refund, chargeback evidence, retry failed refunds | Payouts, Disputes & claims |
| Suspension handling | Reassign or cancel active bookings, notify customers, appeal | Vendor detail |
| SOS & emergency dashboard | Live SOS events, rider location, assign responder | Incidents |
| Review & photo moderation | Flagged reviews, vendor photo queue | Content |
| Manual booking on behalf | Phone-support booking with payment link | All bookings |
| City manager dashboard | Command centre scoped to one city | Command centre |

### Commerce Catalogues
_Pages: Catalogue · Promotions · Cities_

| Feature | Detail | Page |
|---|---|---|
| Add-on catalogue | Master list with default prices | Catalogue & master data |
| Tour packages CRUD | Route, days, bikes, price, shops | Catalogue & master data |
| Subscription plans | Monthly plan pricing and eligibility | Pricing & commission |
| Corporate accounts | B2B clients, contracts, limits, invoices | Vendors, Finance dashboard |
| Gift cards & wallet admin | Issue, balances, expiry, manual credits | Coupons & campaigns |

### Platform Settings & Integrations
_Pages: Settings · Integrations · Audit_

| Feature | Detail | Page |
|---|---|---|
| Integrations | Gateway, maps, SMS/WhatsApp/email, insurer, tracker vendor, transport API — keys, status, webhook logs | Feature flags & experiments |
| Partners & API keys | Partner list, keys, usage, webhook subscriptions | Feature flags & experiments |
| Notification logs | Delivery status per message, provider health | Notification templates |
| Policy & T&C versioning | History, diff, force re-acceptance | Policies & templates |
| Tax & invoice settings | GST rates, TDS %, invoice numbering, e-invoice | Finance dashboard |
| Localisation | Languages, translations, currency formats | Policies & templates |
| Platform settings | Currency, time zone, support contacts, min app versions, marketplace defaults | Feature flags & experiments |
| Data export / deletion requests | Queue with deadlines | Audit log |


## Shared platform

### Telematics & IoT
_Pages: Telematics ingestion_

| Feature | Detail | Page |
|---|---|---|
| GPS / GSM trackers | OBD or hardwired, IMEI provisioning | Telematics ingestion |
| Smart lock / immobiliser | Remote engine cut-off, keyless unlock | Telematics ingestion |
| Sensors | Ignition, battery, tamper / tilt, impact, EV charge state | Telematics ingestion |
| Ingestion pipeline | Event stream (Kafka / SQS), time-series DB, hot / cold storage | Telematics ingestion |
| Geofence & alert engine | Real-time evaluation and routing of alerts | Telematics ingestion |

### Payments Infrastructure
_Pages: Payment & ledger service_

| Feature | Detail | Page |
|---|---|---|
| Payment gateway | Razorpay / Stripe with webhooks | Payment & ledger service |
| Split settlement | Route / Connect: commission, payout, tax split | Payment & ledger service |
| Pre-auth hold / capture / release | Deposit lifecycle | Payment & ledger service |
| Double-entry ledger | Source of truth for money | Payment & ledger service |
| Multi-currency | Tourist markets | Payment & ledger service |

### Search & Booking Engine
_Pages: Search index · Booking & locking engine · Pricing engine_

| Feature | Detail | Page |
|---|---|---|
| Search engine | Geo queries + availability filters (Elasticsearch / Typesense) | Search index (geo + availability) |
| Availability locking | Distributed lock + idempotency, no double booking | Booking & locking engine |
| Booking state machine | Requested → confirmed → active → returned → closed / disputed | Booking & locking engine |
| Pricing engine | Rules, slabs, surge, coupons, taxes | Pricing engine |
| Caching | Availability, pricing, sessions (Redis) | Search index (geo + availability) |

### Notifications & Messaging
_Pages: Notification service_

| Feature | Detail | Page |
|---|---|---|
| Notification service | FCM push, SMS, email, WhatsApp API | Notification service |
| Preference & quiet-hours engine | Per user / vendor channel rules | Notification service |
| In-app chat backend | Rider ↔ shop, support | Notification service |

### Identity, Access & Security
_Pages: Auth & session service_

| Feature | Detail | Page |
|---|---|---|
| RBAC | User, owner, staff, super admin, support, finance | Auth & session service |
| Encrypted document storage | KYC docs, PII masking, retention policy | Media & document storage |
| Consent & privacy | GDPR / DPDP-style consent, data export & deletion | Auth & session service |
| Rate limiting & bot protection | APIs and auth endpoints | Auth & session service |
| Security controls | SOC2-style controls, pen testing | Auth & session service |

### Growth, B2B & Integrations
_Pages: Corporate portal · Public API · Partner docs_

| Feature | Detail | Page |
|---|---|---|
| Corporate / B2B portal | Companies book for employees, monthly invoicing | Corporate portal |
| Public API & webhooks | OAuth API keys, rate limits, partner docs | Public API & webhooks, Partner API docs |
| Travel & hotel partner widgets | Affiliate booking embeds | Public API & webhooks |
| Product analytics | Mixpanel / GA events, funnels | Data warehouse & BI |

### Apps & Clients
_Pages: Web · Mobile apps_

| Feature | Detail | Page |
|---|---|---|
| Responsive website / PWA | Customer site | Home |
| Customer mobile app | iOS + Android | Home |
| Vendor mobile app | Check-in/out, fleet map, offline-first | Dashboard |
| Admin web console | Internal | Command centre |
| Multi-language & accessibility | Localisation, RTL, WCAG | Home |

### Universal UI States
_Pages: Every screen_

| Feature | Detail | Page |
|---|---|---|
| Loading / empty / error / offline states | Skeletons, one-line empty states, retry on error, offline banner | Home |
| Destructive confirmations & unsaved-changes prompts | Delete, immobilise, refund, suspend | Home |
| Form validation | Inline errors, disabled submit | Home |
| Print views | Invoice, agreement, receipt | Home |
| Deep links & session restore | SMS/WhatsApp links open exact screen; re-login keeps form data | Auth & session service |

### Engineering & Operations
_Pages: Observability · Data warehouse · Status page_

| Feature | Detail | Page |
|---|---|---|
| Modular services | Booking, inventory, pricing, payments, telematics, notifications, search | Observability & status page |
| Observability | Logs, metrics, tracing, alerting | Observability & status page |
| Status page | Public uptime | Status page |
| Multi-region, DR, backups | Tested restore | Observability & status page |
| Data warehouse & BI | Metabase / Looker with role-scoped dashboards | Data warehouse & BI |
| CI/CD & environments | Staging, feature flags, rollbacks | Observability & status page |
