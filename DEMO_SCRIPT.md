# Bounzo — 3-Minute Live Demo Script

**Before you start:** Open `/customer` on a fresh seed (if unsure, go to **Ops** → tap **`3 · Reset demo state (bounzo-v1)`** → switch to **Customer**).

> **If something breaks live:** **Ops** → **`3 · Reset demo state (bounzo-v1)`**, restart from **Customer**.

---

## 0:00 — Failed Delivery Story → Locker Redirect & After-Work Pickup (70s)

1. **Set the hook on `Customer`:**
   - Point to the **`+ Checkout`** button next to *"Shopping on Amazon / Flipkart?"* — *"Instead of giving a home address where you aren't home at 2 PM, you pick a Bounzo locker on your commute."*
   - Tap **`+ Checkout`** → select a sample order → tap **`Deliver to Bounzo Locker (pick hub)`**.
2. **Pick a locker on `Lockers`:**
   - Select **`Infocity Tech Park Gate 2`** (or any hub on the Leaflet map) → tap **`Reserve Size M compartment at Infocity Tech Park Gate 2`**.
   - Point out the security note: *capacity is held now, but no customer pickup PIN exists yet* → tap **`Track in My Orders →`**.
3. **Courier deposit (`Courier` → `Kiosk`):**
   - Switch to the **`Courier`** tab → on the new order under *Forward delivery manifest*, tap **`Mark out for delivery (mint deposit PIN)`** → tap **`Deposit at kiosk →`**.
   - On **`Kiosk`**, under *Simulate QR scan — active passes at this locker*, tap **`SCAN QR`** on the **`Courier deposit`** pass → tap **`Close door (sensor confirms)`**.
4. **Customer pickup after work (`Customer` → `Lockers` → `Kiosk`):**
   - Switch to **`Customer`** → tap **`Show pickup QR & PIN →`** on the `Ready for pickup` card (or on the seeded *Logitech MX Master 3S Wireless Mouse* card) → tap **`Go to kiosk terminal →`**.
   - On **`Kiosk`**, tap **`SCAN QR`** on **`Customer pickup`** → tap **`Collect parcel & close door`**. Compartment returns to `FREE`.

---

## 1:10 — Failed Return Pickup Rescue (Hero Flow, 70s)

1. **Trigger from `Customer`:**
   - Point to the **`DEMO`** **`Step 1/4`** bar at the top and the amber rescue banner (*"Doorstep pickup failed 1× — money stuck at home?"*) on **`Zara Structured Trench Coat (Size M)`**.
   - Tap **`Switch to locker drop-off →`**.
2. **Reserve & QR Pass (`Lockers`):**
   - Keep **`Infocity Tech Park Gate 2`** selected → tap **`Hold Size M for 4h & get my drop-off PIN`**.
   - **Screenshot moment:** Pause on **Return drop-off pass** showing the QR code, 6-digit PIN, and the security banner (*your code only — separate from the courier's code*).
   - Tap **`Go to kiosk terminal →`**.
3. **Customer Drop-Off with Proof (`Kiosk`):**
   - Tap **`SCAN QR`** on **`Customer return drop`**.
   - Tap **`Snap sealed parcel + tag photo`** (simulated bay camera proof + SHA-256 hash).
   - Tick all 3 checkboxes under **`2 · Seal & condition checklist`**:
     - `Original brand tags & barcode attached`
     - `Outer polybag / box securely sealed`
     - `All items & accessories placed inside`
   - Tap **`Close door (sensor confirms)`**. Refund clock starts tonight.
4. **Evening 1-Stop Courier Collection & QC (`Courier` → `Kiosk`):**
   - Switch to **`Courier`** → under *Evening return collections — 1 stop, many brands*, tap **`Dispatch evening pickup (mint collection PIN)`** → tap **`Collect at kiosk →`**.
   - On **`Kiosk`**, tap **`SCAN QR`** on **`Courier collect`**.
   - Tick both checkboxes under **`Courier QC verification`**:
     - `Tamper-evident seal intact & matches drop-off photo`
     - `Item & condition verified — approve refund`
   - Tap **`Close door (sensor confirms)`**. Refund is initiated.

---

## 2:20 — Ops Audit Log + Host Partner View (30s)

1. Switch to **`Ops`** (on **`Ops & Audit Ledger`**).
   - Highlight the live KPI cards (**`Free compartments`**, **`Returns waiting`**, **`Rescues in motion`**, **`Refunds initiated`**) and the **Append-only chain-of-custody log** showing every timestamped handover.
2. Tap **`Host Partner View`**.
   - Show **`Site host revenue & footfall (demo estimates)`** — explicitly note these are illustrative demo estimates showing how tech parks, metro stations, hostels, and cafes earn per-parcel revenue share + footfall.

---

## 2:50 — Close with Evidence Numbers (10s)

- **~21%** of Indian D2C orders fail on the **first delivery attempt** (ClickPost, 80M+ orders, 2026); after 3+ failed attempts, **88.5%** end as RTO.
- Fashion e-commerce returns run **20–25% of orders** (Unicommerce, 2026).
- Bounzo turns failed doorsteps into 24/7 commute-point handovers with an append-only chain of custody.
