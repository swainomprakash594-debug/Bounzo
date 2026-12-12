# Bounzo — 24/7 Smart Lockers for Delivery & Returns

**HackOdisha 6.0 · Team 404_DUO**

Bounzo places smart lockers at commute points — office gates, hostel gates, metro stations, cafes — so customers never have to wait at home for a delivery, and never have to wait at home for a return pickup either.

- **Delivery:** choose a Bounzo locker instead of your home address. The courier deposits the parcel in one stop; you collect it after work at 9 PM with a one-time QR/PIN.
- **Returns:** if a doorstep pickup fails (or you can't be home for it), drop the sealed return at a locker anytime. The evening courier collects many brands' returns in one stop, and your refund clock starts the night you drop it.

## Why this problem

- ~21% of Indian D2C orders fail on the **first delivery attempt** (ClickPost, 80M+ orders, 2026); after 3+ failed attempts, 88.5% end as RTO.
- Fashion e-commerce returns run **20–25% of orders** (Unicommerce, 2026), and a return pickup that fails 3 times is cancelled — refund stuck.
- Non-delivery is the #1 e-commerce complaint category in India (79,818 cases to the National Consumer Helpline in 2025).

## How it works

1. Customer orders on Amazon/Flipkart/Meesho/Myntra and picks **"Deliver to Bounzo Locker"** (or taps a rescue banner after a failed doorstep pickup).
2. Bounzo allocates a right-size compartment at the chosen commute locker. **No customer PIN exists yet.**
3. When the parcel goes out for delivery, the courier gets a **separate one-time deposit code** for that exact compartment.
4. Courier deposits, closes the door (sensor confirms shut) → **only then** is the customer's pickup QR/PIN minted.
5. Customer collects 24/7 with that code. Returns mirror the flow: customer drop-off code first, courier gets a separate collection code at evening pickup, QC pass triggers the refund.

Every handover is an append-only, timestamped event — the chain of custody that kills "he said/she said" disputes.

## Current status

Complete interactive HackOdisha 6.0 prototype with all 5 role screens working end-to-end: **Customer** (`/customer` with guided pitch stepper), **Lockers** (`/lockers` with real Leaflet + OpenStreetMap map, search, capacity hold, and QR/PIN passes), **Kiosk** (`/kiosk` and `/kiosk/[lockerId]` digital-twin locker bank, PIN/QR unlock, bay camera photo proof, and checklists), **Courier** (`/courier` forward deposits and 1-stop evening return collections), and **Ops** (`/ops` live occupancy, append-only audit log, host partner estimates, and demo controls).

> All orders, lockers, and metrics in this demo are **simulated sample data** clearly labelled in the UI. State runs on a `localStorage` demo engine (`bounzo-v1`) with no server backend by design, and physical locker hardware is simulated as a digital twin.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000 (redirects to `/customer`). Visit `/ops` to see demo-state counts and reset the demo data.

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js (App Router) + TypeScript |
| UI | Tailwind CSS |
| State | Seeded demo data + localStorage persistence |
| QR codes | Generated in-app (`qrcode.react`) |
| Map | Interactive Leaflet + OpenStreetMap (`leaflet`) |
| Hosting | Vercel |

## Demo walkthrough (3 minutes)

See [DEMO_SCRIPT.md](./DEMO_SCRIPT.md) for the exact minute-by-minute presenter script and UI button labels:

- **0:00 — Delivery redirect & pickup:** Redirect a checkout order to a commute locker (`+ Checkout` → `Lockers`), dispatch & deposit via `Courier` → `Kiosk`, then collect after work with a private one-time QR/PIN.
- **1:10 — Failed return pickup rescue (hero flow):** On `Customer`, tap `Switch to locker drop-off →` on the failed return card, reserve a 4-hour hold and show the QR pass, deposit at `Kiosk` with bay photo proof + 3 seal checks, dispatch evening pickup in `Courier`, and complete `Courier QC verification` at `Kiosk` to initiate the refund.
- **2:20 — Ops & Host Partner View:** Show the live `Ops & Audit Ledger` chain-of-custody log and `Host Partner View` (labelled demo estimates).
- **2:50 — Close with evidence:** ~21% first-attempt failures (ClickPost 2026), 88.5% RTO after 3+ attempts, and 20–25% fashion returns (Unicommerce 2026).

## Project structure

```
app/customer/   Customer home (orders, checkout sim, passes, DemoGuide)
app/lockers/    Locker explorer + Leaflet map + reservation + QR pass
app/kiosk/      Locker terminal directory & [lockerId] digital-twin kiosk
app/courier/    Partner courier console (deposits + evening return pickups)
app/ops/        Occupancy, host partner estimates, audit log, demo controls
lib/types.ts    Domain types
lib/seed.ts     Demo seed data (Bhubaneswar commute hubs)
lib/store.tsx   localStorage-backed global store (bounzo-v1)
lib/engine.ts   Allocation + lifecycle state machine
components/     AppShell, DemoGuide, RoleNav, KioskTerminal, LockerMapLeaflet, ParcelProofThumb, StatusTimeline, icons
```
