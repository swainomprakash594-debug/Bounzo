"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  collectDelivery,
  courierPickup,
  depositDelivery,
  depositReturn,
  openByCode,
} from "@/lib/engine";
import { CameraIcon, CheckIcon, LockIcon, UnlockIcon } from "@/components/icons";
import { useStore } from "@/lib/store";
import type { ParcelProof } from "@/lib/types";

type Role = "COURIER_DEPOSIT" | "CUSTOMER_PICKUP" | "CUSTOMER_RETURN_DROP" | "COURIER_RETURN_COLLECT";

interface Session {
  orderId: string;
  compartmentId: string;
  role: Role;
  checklist: boolean[];
  photoProof: ParcelProof | null;
}

const RETURN_CHECKS = [
  "Original brand tags & barcode attached",
  "Outer polybag / box securely sealed",
  "All items & accessories placed inside",
];

const QC_CHECKS = [
  "Tamper-evident seal intact & matches drop-off photo",
  "Item & condition verified — approve refund",
];

function buzz(pattern: number | number[]) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // Haptics are a nice-to-have; never block the flow.
  }
}

function fakeHash(seed: string): string {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `${(h >>> 0).toString(16).padStart(8, "0")}9f4e2a1c`;
}

function ProofThumb({ proof }: { proof: ParcelProof }) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-emerald-300 bg-emerald-50 p-2.5">
      <svg viewBox="0 0 88 64" className="w-16 h-12 rounded-lg shrink-0 border border-slate-300 bg-slate-100" aria-label="Simulated bay camera photo proof">
        <rect width="88" height="64" fill="#F1F5F9" />
        <polygon points="8,8 80,8 74,56 14,56" fill="#E2E8F0" stroke="#94A3B8" />
        <rect x="22" y="20" width="44" height="28" rx="3" fill="#d97706" stroke="#fbbf24" strokeWidth="1.2" />
        <rect x="41" y="20" width="6" height="28" fill="#fef3c7" opacity="0.9" />
        <polygon points="56,14 68,14 70,24 58,24" fill="#10b981" />
        <text x="11" y="14" fill="#047857" fontSize="5.2" fontFamily="monospace" fontWeight="bold">CAM-BAY • OK</text>
        <text x="11" y="53" fill="#64748B" fontSize="4.8" fontFamily="monospace">{proof.timestampLabel}</text>
      </svg>
      <div className="min-w-0 text-[10px] leading-snug">
        <p className="font-extrabold text-emerald-900 uppercase">Sealed parcel verified (simulation)</p>
        <p className="text-slate-600 truncate">Bay {proof.compartmentId} • {proof.timestampLabel}</p>
        <p className="font-mono text-slate-500 truncate">SHA-256: {proof.hash}</p>
      </div>
    </div>
  );
}

export default function KioskTerminal({ lockerId }: { lockerId: string }) {
  const { state, hydrated, setState } = useStore();
  const [pinInput, setPinInput] = useState("");
  const [error, setError] = useState("");
  const [session, setSession] = useState<Session | null>(null);
  const [lastMessage, setLastMessage] = useState<string | null>(null);
  const [clock, setClock] = useState("");

  useEffect(() => {
    const tick = () =>
      setClock(new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }));
    tick();
    const id = setInterval(tick, 15000);
    return () => clearInterval(id);
  }, []);

  const locker = state.lockers.find((l) => l.id === lockerId) ?? null;
  const compartments = locker ? state.compartments.filter((c) => c.lockerId === locker.id) : [];
  const sessionOrder = session ? state.orders.find((o) => o.id === session.orderId) ?? null : null;
  const sessionComp = session ? compartments.find((c) => c.id === session.compartmentId) ?? null : null;

  const activePasses = locker
    ? state.orders.flatMap((o) => {
        if (o.lockerId !== locker.id) return [];
        const code = state.compartments.find((c) => c.id === o.compartmentId)?.code ?? "—";
        if (o.status === "OUT_FOR_DELIVERY" && o.courierPin)
          return [{ pin: o.courierPin, badge: "Courier deposit", label: `${o.marketplace} • Door ${code}` }];
        if (o.status === "RETURN_PICKUP_DISPATCHED" && o.courierPin)
          return [{ pin: o.courierPin, badge: "Courier collect", label: `${o.marketplace} • Door ${code}` }];
        if (o.status === "READY_FOR_PICKUP" && o.customerPin)
          return [{ pin: o.customerPin, badge: "Customer pickup", label: `${o.marketplace} • Door ${code}` }];
        if (o.status === "RETURN_DROP_RESERVED" && o.customerPin)
          return [{ pin: o.customerPin, badge: "Customer return drop", label: `${o.marketplace} • Door ${code}` }];
        return [];
      })
    : [];

  const recentEvents = locker ? state.events.filter((e) => e.lockerId === locker.id).slice(0, 5) : [];

  function handleUnlock(codeOverride?: string) {
    const clean = (codeOverride ?? pinInput).trim();
    if (!clean) {
      setError("Enter a 6-digit PIN or tap a pass below.");
      return;
    }
    const result = openByCode(state, clean);
    if (!result.ok || !result.orderId || !result.compartmentId || !result.role) {
      setError(result.error ?? "Invalid code.");
      buzz(80);
      return;
    }
    const order = state.orders.find((o) => o.id === result.orderId);
    if (order && order.lockerId !== lockerId) {
      const rightLocker = state.lockers.find((l) => l.id === order.lockerId);
      setError(`This code belongs to ${rightLocker?.name ?? "another locker"} — you are at ${locker?.name ?? "the wrong terminal"}.`);
      return;
    }
    const role = result.role as Role;
    setError("");
    setPinInput("");
    setLastMessage(null);
    buzz([35, 30, 50]);
    setSession({
      orderId: result.orderId,
      compartmentId: result.compartmentId,
      role,
      checklist:
        role === "CUSTOMER_RETURN_DROP"
          ? [false, false, false]
          : role === "COURIER_RETURN_COLLECT"
            ? [false, false]
            : [],
      photoProof: role === "COURIER_RETURN_COLLECT" ? (order?.returnPhotoProof ?? null) : null,
    });
  }

  function capturePhoto() {
    if (!session) return;
    const ts = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
    const comp = compartments.find((c) => c.id === session.compartmentId);
    setSession({
      ...session,
      photoProof: {
        compartmentId: comp?.code ?? session.compartmentId,
        timestampLabel: ts,
        hash: fakeHash(`${session.orderId}-${session.compartmentId}-${Date.now()}`),
      },
    });
    setError("");
  }

  function handleCloseDoor() {
    if (!session) return;
    if (session.role === "CUSTOMER_RETURN_DROP") {
      if (session.checklist.some((v) => !v)) { setError("Tick all 3 seal & condition checks first."); return; }
      if (!session.photoProof) { setError("Capture the bay photo proof first (button above)."); return; }
    }
    if (session.role === "COURIER_RETURN_COLLECT" && session.checklist.some((v) => !v)) {
      setError("Complete both courier QC checks first.");
      return;
    }

    const result =
      session.role === "COURIER_DEPOSIT"
        ? depositDelivery(state, session.orderId)
        : session.role === "CUSTOMER_PICKUP"
          ? collectDelivery(state, session.orderId)
          : session.role === "CUSTOMER_RETURN_DROP"
            ? depositReturn(state, session.orderId, session.checklist, session.photoProof)
            : courierPickup(state, session.orderId);

    if (result.error) {
      setError(result.error);
      return;
    }
    setState(result.state);
    buzz(50);
    setLastMessage(
      session.role === "COURIER_DEPOSIT"
        ? "Parcel deposited — door shut. Customer pickup PIN minted and sent to the customer."
        : session.role === "CUSTOMER_PICKUP"
          ? "Parcel collected. Compartment is free again."
          : session.role === "CUSTOMER_RETURN_DROP"
            ? "Return deposited with photo proof — refund clock started tonight."
            : "QC passed and return collected — refund initiated to the customer.",
    );
    setSession(null);
    setError("");
  }

  if (!hydrated) {
    return <p className="rounded-2xl bg-white border border-slate-200 p-6 text-sm text-slate-500">Loading kiosk…</p>;
  }

  if (!locker) {
    return (
      <section className="mx-auto w-full max-w-2xl rounded-2xl bg-white border border-rose-200 p-6 shadow-sm">
        <h1 className="text-xl font-extrabold text-rose-700">Unknown locker terminal</h1>
        <p className="mt-1 text-sm text-slate-600">“{lockerId}” doesn&apos;t match any Bounzo locker in this demo.</p>
        <Link href="/kiosk" className="mt-4 inline-flex px-4 py-2.5 rounded-xl bg-[#0F1E3D] text-white text-sm font-bold">← Choose a locker terminal</Link>
      </section>
    );
  }

  const roleTitle =
    session?.role === "COURIER_DEPOSIT"
      ? "Place delivery parcel inside & shut the door"
      : session?.role === "CUSTOMER_PICKUP"
        ? "Retrieve your parcel & shut the door"
        : session?.role === "CUSTOMER_RETURN_DROP"
          ? "Capture photo proof, tick seal checks & shut the door"
          : "Inspect photo proof, QC-check, collect & shut the door";

  return (
    <section className="mx-auto w-full max-w-2xl space-y-4">
      <div className="rounded-2xl bg-white border border-slate-200 px-4 py-3.5 flex items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
          <div className="min-w-0">
            <h1 className="font-extrabold leading-tight truncate text-[#0F1E3D]">BOUNZO KIOSK</h1>
            <p className="text-[11px] text-slate-500 truncate">{locker.name}</p>
          </div>
        </div>
        <span className="font-mono font-black text-[#0F1E3D] shrink-0">{clock || "—"}</span>
      </div>

      {lastMessage && (
        <p role="status" className="flex items-start gap-1.5 rounded-xl bg-emerald-50 border border-emerald-300 px-4 py-3 text-sm font-semibold text-emerald-900">
          <CheckIcon className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{lastMessage}</span>
        </p>
      )}

      {/* Locker bank */}
      <div className="rounded-2xl bg-white p-3.5 border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between px-1 pb-2.5 text-[10px] font-bold text-slate-500">
          <span className="uppercase tracking-wider">Compartment bank</span>
          <span className="flex items-center gap-3">
            <span><span className="inline-block w-2 h-2 rounded-full bg-emerald-400 mr-1" />Free</span>
            <span><span className="inline-block w-2 h-2 rounded-full bg-amber-400 mr-1" />Held</span>
            <span><span className="inline-block w-2 h-2 rounded-full bg-indigo-400 mr-1" />Occupied</span>
          </span>
        </div>
        <div className="grid grid-cols-4 gap-2" style={{ perspective: "700px" }}>
          {compartments.map((comp) => {
            const open = session?.compartmentId === comp.id;
            const tone = open
              ? "bg-emerald-100 border-emerald-500 text-emerald-900 ring-2 ring-emerald-300 shadow-sm"
              : comp.status === "reserved"
                ? "bg-amber-50 border-amber-300 text-amber-900"
                : comp.status === "occupied_return"
                  ? "bg-rose-50 border-rose-300 text-rose-900"
                  : comp.status === "occupied_delivery"
                    ? "bg-indigo-50 border-indigo-300 text-indigo-900"
                    : "bg-slate-50 border-slate-200 text-slate-700";
            const label = open
              ? "OPEN"
              : comp.status === "free"
                ? "FREE"
                : comp.status === "reserved"
                  ? "HELD"
                  : comp.status === "occupied_return"
                    ? "RETURN"
                    : "PARCEL";
            return (
              <div key={comp.id} className="relative rounded-xl bg-slate-100 border border-slate-200 overflow-hidden h-16">
                <div className="absolute inset-0 flex items-center justify-center text-[8px] font-mono font-bold text-emerald-600/70">
                  {open ? "BAY OPEN" : ""}
                </div>
                <div
                  style={{ transformOrigin: "left center", transform: open ? "rotateY(-34deg)" : "rotateY(0deg)" }}
                  className={`relative w-full h-full rounded-xl border p-2 transition-transform duration-500 ease-out flex flex-col justify-between ${tone}`}
                >
                  <span className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-extrabold">{comp.code}</span>
                    <span className={`w-2 h-2 rounded-full ${open ? "bg-emerald-500 animate-ping" : comp.status === "free" ? "bg-emerald-400" : comp.status === "reserved" ? "bg-amber-400" : "bg-indigo-400"}`} />
                  </span>
                  <span className="text-[8px] font-bold opacity-90">{label}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {session ? (
        <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-500 p-4 space-y-3 shadow-sm">
          <div>
            <p className="flex items-center gap-1.5 font-extrabold text-emerald-950">
              <UnlockIcon className="w-4 h-4 shrink-0" />
              <span>Compartment {sessionComp?.code ?? session.compartmentId} unlocked!</span>
            </p>
            <p className="text-xs text-emerald-800 mt-0.5">
              {sessionOrder ? `${sessionOrder.marketplace} • ${sessionOrder.item}` : ""} — {roleTitle}
            </p>
          </div>

          {session.role === "CUSTOMER_RETURN_DROP" && (
            <>
              <div className="bg-white rounded-xl border border-emerald-200 p-3 space-y-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wide text-slate-700">1 · Bay camera photo proof (simulation)</p>
                {session.photoProof ? (
                  <ProofThumb proof={session.photoProof} />
                ) : (
                  <button type="button" onClick={capturePhoto} className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold active:scale-[0.99] transition">
                    <CameraIcon className="w-4 h-4 text-emerald-300 shrink-0" /> Snap sealed parcel + tag photo
                  </button>
                )}
              </div>
              <div className="bg-white rounded-xl border border-emerald-200 p-3 space-y-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wide text-slate-700">2 · Seal &amp; condition checklist</p>
                {RETURN_CHECKS.map((label, i) => (
                  <label key={label} className="flex items-center gap-2.5 text-xs text-slate-700 min-h-[28px] cursor-pointer">
                    <input
                      type="checkbox"
                      className="w-5 h-5 accent-emerald-600 shrink-0"
                      checked={session.checklist[i] ?? false}
                      onChange={(e) => {
                        const next = [...session.checklist];
                        next[i] = e.target.checked;
                        setSession({ ...session, checklist: next });
                      }}
                    />
                    {label}
                  </label>
                ))}
              </div>
            </>
          )}

          {session.role === "COURIER_RETURN_COLLECT" && (
            <div className="bg-white rounded-xl border border-emerald-200 p-3 space-y-2.5">
              {session.photoProof && (
                <div>
                  <p className="text-[10px] font-extrabold uppercase text-slate-500 mb-1.5">Customer drop-off photo reference</p>
                  <ProofThumb proof={session.photoProof} />
                </div>
              )}
              <p className="text-[11px] font-extrabold uppercase tracking-wide text-slate-700">Courier QC verification</p>
              {QC_CHECKS.map((label, i) => (
                <label key={label} className="flex items-center gap-2.5 text-xs text-slate-700 min-h-[28px] cursor-pointer">
                  <input
                    type="checkbox"
                    className="w-5 h-5 accent-emerald-600 shrink-0"
                    checked={session.checklist[i] ?? false}
                    onChange={(e) => {
                      const next = [...session.checklist];
                      next[i] = e.target.checked;
                      setSession({ ...session, checklist: next });
                    }}
                  />
                  {label}
                </label>
              ))}
            </div>
          )}

          {error && <p role="alert" className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">{error}</p>}

          <button type="button" onClick={handleCloseDoor} className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold transition active:scale-[0.99]">
            <LockIcon className="w-4 h-4 shrink-0" /> {session.role === "CUSTOMER_PICKUP" ? "Collect parcel & close door" : "Close door (sensor confirms)"}
          </button>
        </div>
      ) : (
        <div className="rounded-2xl bg-white border border-slate-200 p-4 text-slate-900 space-y-3 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-extrabold uppercase tracking-wide">Enter 6-digit PIN or scan QR</p>
            <span className="text-[10px] font-bold text-emerald-600">Single-use token</span>
          </div>
          <div className="flex gap-2">
            <input
              value={pinInput}
              onChange={(e) => { setPinInput(e.target.value.replace(/\D/g, "").slice(0, 6)); setError(""); }}
              onKeyDown={(e) => { if (e.key === "Enter") handleUnlock(); }}
              inputMode="numeric"
              autoComplete="off"
              placeholder="••••••"
              aria-label="6 digit locker PIN"
              className="flex-1 min-w-0 text-center font-mono text-xl font-black tracking-[0.35em] py-3 px-3 rounded-xl bg-slate-50 border-2 border-slate-300 text-[#0F1E3D] placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
            />
            <button type="button" onClick={() => handleUnlock()} className="px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold shrink-0 transition active:scale-[0.97]">
              Unlock
            </button>
          </div>
          {error && <p role="alert" className="text-xs font-semibold text-rose-800 bg-rose-50 border border-rose-300 rounded-xl px-3 py-2">{error}</p>}

          <div className="grid grid-cols-3 gap-1.5">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9", "Clear", "0", "⌫"].map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setError("");
                  if (key === "Clear") setPinInput("");
                  else if (key === "⌫") setPinInput((p) => p.slice(0, -1));
                  else if (pinInput.length < 6) setPinInput((p) => p + key);
                }}
                className="min-h-[48px] rounded-xl bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-200 shadow-sm font-mono text-sm font-bold text-slate-800 transition active:scale-[0.97]"
              >
                {key}
              </button>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-200 space-y-2">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">
              Simulate QR scan — active passes at this locker
            </p>
            {activePasses.length === 0 ? (
              <p className="text-[11px] text-slate-500">No active codes right now. Reserve a locker pass on the Customer tab first.</p>
            ) : (
              activePasses.map((pass) => (
                <button
                  key={pass.pin}
                  type="button"
                  onClick={() => handleUnlock(pass.pin)}
                  className="w-full min-h-[48px] flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-left transition active:scale-[0.99]"
                >
                  <span>
                    <span className="block text-[11px] font-bold">{pass.badge} • {pass.label}</span>
                    <span className="block text-[10px] font-mono text-emerald-700">Tap to scan (PIN {pass.pin})</span>
                  </span>
                  <span className="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-extrabold shrink-0">SCAN QR</span>
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* Recent events for this locker */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Latest at this locker</h2>
        {recentEvents.length === 0 ? (
          <p className="mt-2 text-xs text-slate-400">No events yet for this locker in the demo.</p>
        ) : (
          <ul className="mt-2.5 space-y-2">
            {recentEvents.map((ev) => (
              <li key={ev.id} className="text-[11px] leading-snug border-b border-slate-100 pb-2 last:border-0 last:pb-0">
                <span className="font-mono font-bold text-[#0F1E3D]">{ev.type}</span>{" "}
                <span className="text-slate-500">• {ev.actorRole} • {new Date(ev.timestamp).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</span>
                <span className="block text-slate-600 mt-0.5">{ev.note}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="text-center text-[11px] text-slate-400">
        Simulated kiosk terminal — in production this screen runs on the locker&apos;s touchscreen, connected to door motors + sensors.
      </p>
    </section>
  );
}
