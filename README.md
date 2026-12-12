<div align="center">

<img src="public/logo-mark.png" alt="Bounzo logo" width="120" />

# Bounzo

### 24/7 Smart Lockers for Delivery & Returns

**Drop it tonight. Collect it after work. Every handover on record.**

Your courier came at 2 PM. You were at work.<br/>Bounzo puts lockers on your commute — office gates, hostels, metro stations, cafes.

[![Live Demo](https://img.shields.io/badge/🌐_Live_Demo-bounzo.vercel.app-059669?style=for-the-badge)](https://bounzo.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Leaflet](https://img.shields.io/badge/Leaflet-199900?style=for-the-badge&logo=leaflet&logoColor=white)](https://leafletjs.com)

**HackOdisha 6.0 · Team 404_DUO**

</div>

---

## 🚨 The problem

Delivery and return pickups fail for one boring reason: **courier hours (10 AM–7 PM) collide with your work hours.**

| Evidence | Number | Source |
|---|---|---|
| Orders failing on the **first delivery attempt** | **~21%** | ClickPost, 80M+ Indian orders, 2026 |
| Ending as RTO after 3+ failed attempts | **88.5%** | ClickPost NDR ladder, FY2026 |
| Fashion e-commerce returns | **20–25% of orders** | Unicommerce, Apr 2026 |
| Non-delivery complaints (India, 2025) | **79,818** (+68% YoY) | National Consumer Helpline |
| Cost per failed delivery / RTO cycle | **₹180–400** | Industry cost models |

And returns are worse: after **3 failed doorstep pickups, the return is cancelled** and the refund is stuck. Real customer threads across Amazon, Flipkart, and Meesho describe month-long refund blocks, "customer unavailable" statuses marked while the customer waited at home, and agents who never showed up.

> Tracking apps can't fix a timing collision. **A locker can.**

---

## 💡 The solution

Bounzo places smart lockers at commute points. Customers choose **"Deliver to Bounzo Locker"** at checkout — or rescue a failed pickup with one tap — and never wait at home again.

```mermaid
flowchart LR
    subgraph DELIVERY["📦 Delivery"]
        D1[Order on Amazon / Flipkart / Meesho] --> D2[Pick Bounzo Locker]
        D2 --> D3{Compartment<br/>allocated}
        D3 --> D4[Courier deposits<br/>with deposit code]
        D4 --> D5[Door closes →<br/>customer PIN minted]
        D5 --> D6[Collect after work<br/>QR / PIN · 24/7]
    end
    subgraph RETURNS["↩️ Returns"]
        R1[Doorstep pickup fails] --> R2[One-tap locker rescue]
        R2 --> R3[Drop sealed parcel<br/>photo + checklist]
        R3 --> R4[Evening courier<br/>bulk pickup + QC]
        R4 --> R5[Refund initiated ✓]
    end
    style D6 fill:#DCFCE7,stroke:#059669
    style R5 fill:#DCFCE7,stroke:#059669
```

### 🔐 Just-in-time security (the clever part)

- **Checkout:** capacity held. *No customer PIN exists yet.*
- **Dispatch:** the **courier** gets a single-use deposit code for one exact compartment.
- **Door-close sensor fires:** the courier's code **burns**, and only *then* is the **customer's** pickup QR/PIN minted.
- **Returns mirror it:** customer drop-off code first, courier gets a *separate* collection code at evening dispatch.

Every handover is an **append-only, timestamped event** — a chain of custody that ends "he said / she said" disputes.

---

## ✨ Features

| Screen | Route | Highlights |
|---|---|---|
| 🧑‍💻 **Customer** | `/customer` | Order cards + live timelines · failed-pickup **rescue banner** · checkout simulation · guided pitch stepper |
| 🗺️ **Lockers** | `/lockers` | **Real interactive map** (Leaflet + OSM): drag/zoom, area search, live availability dots · size-matched reservation · real QR pass |
| 🔓 **Kiosk** | `/kiosk/[lockerId]` | Digital-twin locker terminal: swinging door animation · PIN keypad + QR scan · bay photo proof · seal/QC checklists |
| 🚚 **Courier** | `/courier` | Forward manifest (dispatch mints deposit PIN) · 1-stop evening return collection · QC → refund initiated |
| 📊 **Ops** | `/ops` | Network occupancy · append-only audit ledger · host-partner economics · live demo controls (fail pickup / expire / reset) |

**Plus:** mobile-first responsive design (bottom tab bar on phones), custom SVG icon set (no emojis), your-brand logo integration, and guided demo stepper that advances with live app state.

---

## 🛠️ Tech stack

| Layer | Choice |
|---|---|
| **Framework** | Next.js 16 (App Router) + TypeScript |
| **UI** | Tailwind CSS v4, light theme, custom SVG icons |
| **Map** | Leaflet (dynamically imported) + OpenStreetMap tiles — zero API keys |
| **QR codes** | `qrcode.react` — real, scannable, generated in-app |
| **State engine** | `lib/engine.ts` lifecycle state machine + `lib/store.tsx` (localStorage `bounzo-v1`, resettable seed) |
| **Hosting** | Vercel · **Live:** [bounzo.vercel.app](https://bounzo.vercel.app) |

> **Why no server/backend?** Deliberate demo-day reliability: the engine runs entirely in the browser over seeded data labelled *DEMO DATA / simulated* in the UI. No network dependency = the demo cannot die on stage. Production would swap the store for real APIs (marketplace/courier/locker OEM) behind the same engine contracts.

---

## 🚀 Run locally

```bash
npm install
npm run dev
```

Open **http://localhost:3000** → redirects to `/customer`. Try `/ops` → **Reset demo state** to restore the seeded scenario anytime.

## 🎬 3-minute demo walkthrough

| Time | Flow |
|---|---|
| **0:00** | Checkout → pick a locker on the real map → reserve |
| **0:30** | Courier dispatches (deposit code) → kiosk door opens → customer PIN mints |
| **1:10** | **Rescue flow:** failed pickup banner → QR pass → kiosk drop with photo proof → refund clock starts |
| **2:20** | Courier evening pickup + QC → refund initiated → Ops audit log proof |
| **2:50** | Evidence close: 21% · 88.5% · 20–25% — *"Bounzo removes the appointment."* |

---

## 📁 Project structure

```
app/
  customer/     Order cards, checkout sim, rescue banner, guided stepper
  lockers/      Real map explorer + picker + reservation + QR pass
  kiosk/        Terminal selector + [lockerId] digital-twin kiosk
  courier/      Partner console (deposits + evening return pickups)
  ops/          Occupancy, audit ledger, host view, demo controls
lib/
  types.ts      Domain types (Locker, Compartment, Order, Reservation, EventLog)
  seed.ts       6 Bhubaneswar lockers · 48 compartments · 8 sample orders
  store.tsx     localStorage-backed global store (bounzo-v1)
  engine.ts     Allocation + lifecycle state machine + credential rules
components/     AppShell, RoleNav, DemoGuide, KioskTerminal,
                LockerMapLeaflet, ParcelProofThumb, StatusTimeline, icons (SVG)
public/         logo-mark.png · logo-full.png
```

---

## ⚠️ Honest scope

Real in this demo: allocation logic, credential timing/security rules, state machines, audit events, QR generation, map interaction.
Simulated (labelled in UI): locker hardware, courier/seller apps, orders/prices/metrics, photo proof, host revenue.
Roadmap: accounts, marketplace/courier APIs, payments, OEM locker integration.

---

## 👥 Team 404_DUO

| Member | GitHub |
|---|---|
| **Hara Prasad Gouda** | [@HaraPrasadGouda](https://github.com/HaraPrasadGouda) |
| **Omprakash Swain** | [@swainomprakash594-debug](https://github.com/swainomprakash594-debug) |

---

<div align="center">

**Bounzo** — 24/7 smart lockers for delivery & returns

Built with ❤️ by **Team 404_DUO** · HackOdisha 6.0

[🌐 Live Demo](https://bounzo.vercel.app) · [🎬 Demo Video](https://bounzo.vercel.app) · [🐙 Source](https://github.com/swainomprakash594-debug/Bounzo)

</div>
