# Stitch prompts — Bike Rental MVP (blue & white)

Paste in order into one Stitch project (Web mode): **0 → S1 → S2 → S3 → U1 → U2 → U3 → A1 → A2 → S4 → F → Z**. Wait for each to finish. Every screen is produced as two separate frames: `— Desktop` (1440×900) and `— Mobile` (390×844).

---

## PROMPT 0 — Design system + rules (paste first)

Design the UI for a bike & scooter rental MVP with three apps: **Shop Owner**, **User**, **Super Admin**. Minimal blue-and-white theme: soft light-blue-grey page, white rounded cards with a faint shadow, one royal-blue primary for buttons, prices and active states, lots of white space. No illustrations, no dark mode.

Tokens:
- Background #EEF2F7 (page), #FFFFFF (cards), #F5F7FA (image backdrops, input fills)
- Primary #1A4BD1, hover #153FB0, light tint #E8EEFB (selected chips, active nav)
- Deep-blue header band (mobile top / auth panel) #0F2F8A → #1A4BD1
- Text #111827, secondary #6B7280, placeholder #9CA3AF; borders #E5E9F0
- Success #16A34A on #E8F7EE, Warning #D97706, Error #DC2626
- Radius 16px cards / 12px inputs & buttons / 999px pills; shadow 0 2px 12px rgba(17,24,39,.06)
- Inter: title 28 semibold, section 18 semibold, body 14, caption 12 grey; prices bold blue with "/day" small grey; Lucide icons 20px 1.5px

Components: primary button solid blue 48px radius 12 (full-width on mobile); secondary white + border + blue text; inputs white 44px radius 12 with leading icon; chips white/border, selected = blue tint; status pills (Confirmed blue, Active green, Completed grey, Cancelled red); vehicle card = light-grey image backdrop, brand small grey, model bold, "₹1,200 /day · ₹150 /hr" blue, green "Available" or amber "Available from 26 May, 6 PM" badge; spec grid 2×2 bordered cells; key-value receipt list (grey label left, bold value right, total blue); success state = big blue check + headline + receipt list + buttons; photo capture slot = dashed box with camera icon → thumbnail after capture; tables = white card, grey header, 56px rows; on mobile tables become stacked cards.

Layout: Desktop 1440×900 — User site uses a 1200px centred container with top nav; Shop Owner and Super Admin use a 240px white sidebar + top bar. Mobile 390×844 — single column, 16px padding, deep-blue header band, bottom tab bar (User: Home / Bookings / Profile; Shop Owner: Bookings / Fleet / Analytics; Super Admin: Shops / Vehicles / Analytics), sticky bottom CTA, sidebar becomes a drawer, date/time pickers as bottom sheets.

Rules:
1. Three groups: **Shop Owner (S-)**, **User (U-)**, **Super Admin (A-)**. Keep them in separate sections.
2. Every screen = two frames: `S-01 Login — Desktop` and `S-01 Login — Mobile`. Desktop frames in a "Desktop" sub-section, Mobile frames in a "Mobile" sub-section, same order.
3. Vehicle information (brand, model, photo, specs) is uploaded once by Super Admin; Shop Owners only pick a vehicle from that list and enter their charges.
4. Real content: shop "Goa Bike Hub", user "Kurnia Lee", vehicles Honda Activa 6G ₹450/day, Yamaha NMAX 155 ₹1,200/day, Royal Enfield Classic 350 ₹1,500/day, Ather 450X ₹900/day; location Goa.
5. Build only what is listed in the prompts. Do not add extra features or pages.

Reply with a one-line confirmation; do not generate screens yet.

---

# SHOP OWNER (S-)

## PROMPT S1 — Login, fleet

Using Prompt 0 rules, create these Shop Owner screens, each as Desktop + Mobile frames. Sidebar items: Bookings, Fleet, Analytics. Desktop auth = split layout (left deep-blue panel with logo, right white form card); mobile = full-screen form.

- **S-01 Login / Sign up** — phone number with +91, "Send OTP".
- **S-02 OTP** — 6 boxes, "Resend in 0:30", "Verify & login"; wrong-code error.
- **S-03 All fleet** — grid/table of the shop's vehicles: photo, brand + model, number plate, ₹/day, ₹/hour, status (Available / On rent); "Remove" action per vehicle with a confirmation modal ("Remove Honda Activa 6G · GA 07 AB 2026 from your fleet?"); "Add fleet" primary button; empty state "No vehicles yet — Add fleet".
- **S-04 Add fleet — Step 1 Select vehicle** — searchable list of vehicles already uploaded by Super Admin (photo, brand, model, engine cc, type); tap to select; selected card highlighted with blue tint.
- **S-05 Add fleet — Step 2 Charges** — selected vehicle summary card (photo + specs, read-only); inputs: number plate, per-day charge ₹, per-hour charge ₹; "Add to fleet" → success toast and return to S-03.

## PROMPT S2 — Bookings, pickup, return

Using Prompt 0 rules, create (Desktop + Mobile):

- **S-06 Bookings** — date & time selector at top (pick a date/date-range and time window to view bookings); search bar "Search by user name or phone"; tabs Today / Upcoming / Active / Completed; each booking card/row: user name, phone, vehicle + plate, pickup date-time, drop-off date-time, status pill; tap → S-07.
- **S-07 Booking detail** — sections: **User** (name, phone, photo, verification status Verified / Not verified, Aadhaar & DL thumbnails), **Vehicle** (photo, model, plate, ₹/day, ₹/hour), **Booking** (pickup & drop-off date-time, location, amount paid, coupon, extra helmets), **Live tracking** (map with vehicle location during rental), **Pickup record** (time, photos, start km, plate) and **Return record** (time, photo, end km, extra payment) once filled; buttons "Start pickup" (before) / "Start return" (during).
- **S-08 Pickup — hand over** — pickup time auto-filled (editable); "Vehicle photos" capture slots (front, back, left, right); "Speedometer photo" slot + "Start km" number input (manual allowed); "Number plate" text input + "Scan plate" camera option; **User verification** block: if Verified → green tick; if Not verified → Aadhaar image, DL image, and a "Verify user" button that marks the user Verified; "Enter OTP from user" 4–6 box input; "Confirm hand-over" primary button (disabled until OTP entered).
- **S-09 Return — take back** — return time auto-filled (editable); "Speedometer photo" slot + "End km" input (manual allowed); km used computed (end − start); "Continue to extra payment".
- **S-10 Extra payment** — always shown: line items with amount inputs (Extra km, Late return, Fuel, Damage, Other) each defaulting to ₹0; total; "Collected via" Cash / UPI; "Complete return" (works even when total is ₹0) → S-07 with status Completed.

## PROMPT S3 — Analytics

Using Prompt 0 rules, create (Desktop + Mobile) with date-range filter (Daily / Weekly / Monthly / Custom) at the top:

- **S-11 Analytics — Revenue & money** — tiles and charts for: Daily / weekly / monthly revenue (line chart with "same period last year" comparison); Revenue per bike per day (RevPAB = revenue ÷ (bikes × days)) highlighted as the key number; Average booking value (revenue ÷ rentals); Revenue by bike type (scooter, geared, e-bike, premium) bar chart; Revenue by source (walk-in, online, hotel/agency, app) donut; Extras revenue (helmets, locks, insurance, delivery, late fees, damage) with % of income; Gross margin per bike (revenue − maintenance − insurance − depreciation) table; Net profit & profit margin tile; Cash flow (deposits received vs refunded, pending payments).
- **S-12 Analytics — Fleet utilization** — Utilization rate (days rented ÷ days available) with bands (<40% too many bikes, >75% buy more); Utilization by bike type bars; Utilization by day of week and by hour heatmap; Turned-away / lost bookings counter; Idle days per bike table (flag >30%); Average rental duration (hourly / daily / weekly split).

---

# USER (U-)

## PROMPT U1 — Login, profile, home, search

Using Prompt 0 rules, create these User screens (Desktop + Mobile). Bottom tabs on mobile: Home / Bookings / Profile.

- **U-01 Login / Sign up** — phone with +91, "Send OTP".
- **U-02 OTP** — 6 boxes, resend timer, "Verify".
- **U-03 Create profile** — name; "Verify identity" with two options: **"Verify with DigiLocker"** (fetches Aadhaar + Driving Licence, shows Verified ✓) or **"Verify at the shop during pickup"** (status stays Not verified); "Continue".
- **U-04 Home** — location field with "Use GPS" button or manual city/area entry; Pickup date & time; Drop-off date & time; "Search" primary button. Desktop: centred search card on light background; mobile: deep-blue header with the form card overlapping.
- **U-05 Search results** — list/grid of vehicle cards: image, brand + model, ₹/day and ₹/hour, total for the selected period, shop name & distance, specs line; availability badge: green "Available" or amber "Available from 26 May, 6 PM" (from shop owner's booking data); each card has "View details" and "Book now"; filter by type and sort by price.
- **U-06 Vehicle details** — photo carousel, brand + model, ₹/day · ₹/hour, spec grid (engine, transmission, type, year), shop name & address, availability for the selected dates, "Book now" sticky bottom button.

## PROMPT U2 — Booking & payment

Using Prompt 0 rules, create (Desktop + Mobile):

- **U-07 Booking summary** — vehicle card; pickup date-time, drop-off date-time, pickup location (shop address with map thumbnail); **Coupons** input with "Apply"; **Extra helmets** stepper (0–2) with price; other details: rider name & phone (from profile); price breakdown (rental charge, helmets, coupon discount, total); "Proceed to pay ₹1,450".
- **U-08 Razorpay payment** — Razorpay checkout sheet/modal state (UPI, card, net banking) over the summary; processing state; failed state with "Retry".
- **U-09 Booking confirmed** — blue check, "Booking confirmed"; large **Pickup OTP** (e.g. 4829) with note "Show this OTP to the shop owner at pickup"; details: booking ID, vehicle + plate, shop name & address, pickup date-time, drop-off date-time, amount paid, helmets, coupon; "View booking".

## PROMPT U3 — Bookings, profile, pages

Using Prompt 0 rules, create (Desktop + Mobile):

- **U-10 My bookings** — tabs Upcoming / Current / Past; cards with vehicle image, shop, pickup & drop-off date-time, status pill, amount; tap → booking detail with the same info as U-09 plus pickup/return times and extra payment when completed.
- **U-11 Profile** — photo, name, phone, verification status (Verified via DigiLocker / Not verified — "Verify with DigiLocker" button), Aadhaar & DL status, "Log out".
- **U-12 Contact us** — phone, email, WhatsApp button, message form (name, phone, message, "Send").
- **U-13 Required pages** — Terms & Conditions, Privacy Policy, Refund & Cancellation Policy (simple article layout with sticky table of contents on desktop).

---

# SUPER ADMIN (A-)

## PROMPT A1 — Login, locations, shops, shop owners, vehicles

Using Prompt 0 rules, create these Super Admin screens (Desktop + Mobile). Sidebar: Locations, Shops, Shop owners, Vehicles, Analytics.

- **A-01 Login / OTP** — phone + OTP (same pattern as S-01/S-02).
- **A-02 Locations** — list (name, city, number of shops), "Add location" modal: location name, city, map pin.
- **A-03 Shops** — table (shop name, location, owner, fleet size, status), "Add shop" form: shop name, location (select), address, phone, photo.
- **A-04 Shop owners** — table (name, phone, shop, status), "Create shop owner ID" form: name, phone (this phone becomes the login), assign shop; success shows "Login ID created — owner can log in with phone + OTP".
- **A-05 Vehicles (master list)** — table/grid of vehicles available to all shops: photo, brand, model, engine cc, type (scooter / geared / e-bike / premium), year; "Add vehicle" form: brand, model, type, engine cc, transmission, year, photo upload; edit/remove.

## PROMPT A2 — Analytics

Using Prompt 0 rules, create (Desktop + Mobile). Filters at the top: date & time range, location, shop.

- **A-06 Analytics — Revenue & money** — same metrics as S-11 aggregated across shops, filterable: revenue (daily/weekly/monthly with last-year comparison), RevPAB, average booking value, revenue by bike type, revenue by source, extras revenue, gross margin per bike, net profit & margin, cash flow.
- **A-07 Analytics — Fleet utilization** — same metrics as S-12 aggregated and filterable: utilization rate with bands, by bike type, by day of week / hour, turned-away bookings, idle days per bike, average rental duration.
- **A-08 Analytics — Customers** — New vs repeat customers with **Repeat rate** (flag >30% good); **Customer lifetime value** (avg spend × avg visits); **Customer source** (Google Maps, Instagram, hotel referral, walk-by, friend referral) bar chart; **Customer type** (tourists, locals, students, delivery riders) donut; **Ratings & reviews** (Google rating count and average); **Cancellations & no-shows** counts and rate; **Complaints by category** (bike condition, pricing, staff, delay) ranked; below, a **customer table** with user details (name, phone, verification, type, source, visits, total spend, last booking) and click-through to a user detail panel listing their bookings.

---

## PROMPT S4 — Manual booking (walk-in user) — paste after A2, before F

Using Prompt 0 rules, add the walk-in manual booking feature to the Shop Owner app (Desktop + Mobile frames). Same components as the User booking screens.

- **UPDATE S-03 All fleet** — add a "Manual booking" secondary button on every vehicle card/row (next to "Remove"); disabled with tooltip "On rent" when the vehicle is currently rented.
- **S-13 Manual booking — User details** — header "Manual booking · Honda Activa 6G · GA 07 AB 2026"; inputs: user phone number (+91), user name; "Send OTP to user". If the phone already exists, name auto-fills and shows "Existing user · Verified / Not verified".
- **S-14 Manual booking — OTP** — "Enter the OTP sent to the user's phone +91 98••• ••210", 6 boxes, resend timer, "Verify".
- **S-15 Manual booking — Dates** — vehicle summary card (photo, model, plate, ₹/day · ₹/hour, read-only); pickup location fixed to the shop; Pickup date & time (defaults to now); Return date & time; "Continue"; error if the vehicle is already booked for that period, showing the conflicting booking's time.
- **S-16 Manual booking — Summary & payment** — same layout as U-07: vehicle, pickup & return date-time, shop location, Coupons input with "Apply", Extra helmets stepper, rider name & phone; price breakdown (rental charge, helmets, discount, total); **Payment method**: radio "Cash" (amount received input, note "recorded in system") or "Online" (sends Razorpay payment link to the user's phone; status Pending → Paid); "Confirm booking".
- **S-17 Manual booking — Confirmed** — blue check "Booking created"; booking ID, user, vehicle, pickup & return date-time, amount, payment method (Cash — recorded / Online — Paid), pickup OTP; buttons "Start pickup now" → S-08 and "Back to bookings" → S-06 (booking appears in Today / Upcoming with a "Walk-in" tag).

---

## PROMPT F — Flows

Add a "Flows" section. For each flow: name, numbered steps, screen thumbnails linked with connectors from the trigger button, mobile frames for User, desktop frames for Shop Owner and Super Admin.

- **Flow 1 — Super admin setup**: A-01 login → A-02 add location → A-03 add shop → A-04 create shop owner ID → A-05 add vehicles to master list.
- **Flow 2 — Shop owner adds fleet**: S-01 phone → S-02 OTP → S-03 fleet (empty) → "Add fleet" → S-04 select vehicle → S-05 enter plate + ₹/day + ₹/hour → S-03 fleet listed. Remove: S-03 "Remove" → confirm → removed.
- **Flow 3 — User books**: U-01 phone → U-02 OTP → U-03 create profile (DigiLocker or verify at shop) → U-04 home: location (GPS/manual) + pickup & drop-off date-time → "Search" → U-05 results (available / available-from badge) → "View details" → U-06 → "Book now" (or "Book now" directly from U-05) → U-07 summary (coupon, helmets) → "Proceed to pay" → U-08 Razorpay → success → U-09 confirmation with pickup OTP → U-10 My bookings (Upcoming). Branch: payment failed → retry.
- **Flow 4 — Pickup at shop**: S-06 bookings → search by name/phone → S-07 booking detail → "Start pickup" → S-08: pickup time auto → vehicle photos → speedometer photo / start km → number plate → user verification (verified ✓, or view Aadhaar + DL → "Verify user") → enter user's OTP (from U-09) → "Confirm hand-over" → S-07 status Active; U-10 shows Current with live tracking on S-07.
- **Flow 5 — Return at shop**: S-06 → S-07 (Active) → "Start return" → S-09 speedometer photo / end km, return time auto → S-10 extra payment (even ₹0) → "Complete return" → S-07 Completed; U-10 moves to Past with extra payment shown.
- **Flow 7 — Walk-in manual booking**: S-03 fleet → "Manual booking" on a vehicle → S-13 user phone + name → "Send OTP" → S-14 OTP → S-15 pickup & return date-time → S-16 summary (coupon, helmets) + payment Cash (recorded) or Online link → "Confirm booking" → S-17 → "Start pickup now" → S-08 (same pickup flow, OTP already verified) → S-07 Active → later Flow 5 return. Booking shows in S-06 with "Walk-in" tag and in the user's U-10 if they log in.
- **Flow 6 — Analytics**: S-06 → sidebar Analytics → S-11 / S-12 with date filter; A-01 → A-06 / A-07 / A-08 with date, location, shop filters → customer table → user detail.

---

## PROMPT Z — Completeness check

List every screen (S-01…S-17, U-01…U-13, A-01…A-08) with Desktop ✓/✗ and Mobile ✓/✗, and the flow(s) it appears in. Generate every ✗. Confirm no screen or feature beyond this list was added.

---

**Totals:** Shop Owner 17 · User 13 · Super Admin 8 = **38 screens × Desktop + Mobile**, 7 flows.
