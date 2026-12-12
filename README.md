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

In active development for HackOdisha 6.0. Done so far: app shell with role navigation (Customer / Lockers / Kiosk / Courier / Ops), the full locker data layer (types, seed data, localStorage store, allocation/state-machine engine), and build verification. Customer, kiosk, and courier screens are being built next.

> All orders, lockers and metrics in this demo are **simulated sample data**, clearly labelled in the UI. Locker hardware is simulated with a digital-twin kiosk; production hardware would be partner-supplied.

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
| QR codes | Generated in-app (`qrcode.react`, added with the locker-picker step) |
| Map | Custom schematic SVG (no maps API dependency) |
| Hosting | Vercel |

## Project structure

```
app/customer/   Customer home (orders, passes, timelines)
app/lockers/    Locker picker + reservation + QR pass
app/kiosk/      Locker terminal simulation
app/courier/    Partner courier console (simulated)
app/ops/        Occupancy, audit log, demo controls
lib/types.ts    Domain types
lib/seed.ts     Demo seed data (Bhubaneswar commute hubs)
lib/store.tsx   localStorage-backed global store
lib/engine.ts   Allocation + lifecycle state machine
components/     Shared UI (AppShell top bar, ...)
```
