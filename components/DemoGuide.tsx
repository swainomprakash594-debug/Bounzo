"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRightIcon, XIcon } from "@/components/icons";
import { useStore } from "@/lib/store";

interface StepInfo {
  step: string;
  text: string;
  target: string;
  cta: string;
}

export default function DemoGuide() {
  const { state, hydrated } = useStore();
  const [hidden, setHidden] = useState(false);

  if (!hydrated || hidden) return null;

  const rescueOrder = state.orders.find((o) => o.status === "RETURN_RESCUE_NEEDED");
  const reservedOrder = state.orders.find((o) => o.status === "RETURN_DROP_RESERVED");
  const depositedOrder = state.orders.find((o) => o.status === "RETURN_DEPOSITED");
  const dispatchedOrder = state.orders.find((o) => o.status === "RETURN_PICKUP_DISPATCHED");

  let info: StepInfo;
  if (rescueOrder) {
    info = {
      step: "Step 1/4",
      text: "Tap Switch to locker drop-off on the failed return card",
      target: "/customer",
      cta: "Customer",
    };
  } else if (reservedOrder) {
    info = {
      step: "Step 2/4",
      text: "Open the drop-off QR pass, then Go to kiosk terminal",
      target: `/lockers?orderId=${reservedOrder.id}&type=return&pass=1`,
      cta: "Open pass",
    };
  } else if (depositedOrder) {
    info = {
      step: "Step 3/4",
      text: "Dispatch evening pickup in Courier, then collect at Kiosk",
      target: "/courier",
      cta: "Courier",
    };
  } else if (dispatchedOrder) {
    info = {
      step: "Step 3/4",
      text: "Collect at Kiosk and complete QC checks",
      target: dispatchedOrder.lockerId ? `/kiosk/${dispatchedOrder.lockerId}` : "/kiosk",
      cta: "Kiosk",
    };
  } else {
    info = {
      step: "Step 4/4",
      text: "Loop complete - show the audit log in Ops",
      target: "/ops",
      cta: "Ops",
    };
  }

  return (
    <aside
      aria-label="Guided pitch demo stepper"
      className="rounded-2xl bg-indigo-50 border border-indigo-200 px-3.5 py-2.5 text-[#0F1E3D] shadow-sm flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5"
    >
      <div className="min-w-0 flex-1 space-y-0.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-extrabold uppercase tracking-wider">
            DEMO
          </span>
          <span className="text-[11px] font-extrabold uppercase tracking-wide text-indigo-800">
            {info.step}
          </span>
        </div>
        <p className="text-xs font-bold leading-snug text-[#0F1E3D]">{info.text}</p>
      </div>

      <div className="flex items-center gap-1.5 shrink-0 ml-auto">
        <Link
          href={info.target}
          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#0F1E3D] hover:bg-slate-800 text-white text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap transition active:scale-[0.98]"
        >
          <span>{info.cta}</span>
          <ArrowRightIcon className="w-3.5 h-3.5 shrink-0" />
        </Link>
        <button
          type="button"
          onClick={() => setHidden(true)}
          aria-label="Hide demo guide"
          className="min-h-[44px] min-w-[44px] rounded-xl bg-white/80 hover:bg-white border border-indigo-200 text-[#0F1E3D] inline-flex items-center justify-center transition active:scale-[0.97]"
        >
          <XIcon className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
}
