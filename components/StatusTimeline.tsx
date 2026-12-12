import type { TimelineEntry } from "@/lib/types";

function formatTime(iso: string): string {
  try {
    const d = new Date(iso);
    const day = d.getDate();
    const month = d.toLocaleString("en-IN", { month: "short" });
    const time = d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
    return `${day} ${month} ${time}`;
  } catch {
    return "Just now";
  }
}

/** Last few lifecycle moments for one order, newest first. */
export default function StatusTimeline({ entries }: { entries: TimelineEntry[] }) {
  const shown = entries.slice(-3).reverse();
  if (shown.length === 0) return null;

  return (
    <ol className="space-y-1.5">
      {shown.map((ev, i) => (
        <li key={`${ev.time}-${i}`} className="flex items-start gap-2 text-[11px] leading-snug">
          <span
            aria-hidden
            className={`mt-1 w-2 h-2 rounded-full shrink-0 ${
              ev.alert ? "bg-rose-500" : i === 0 ? "bg-emerald-500" : "bg-slate-300"
            }`}
          />
          <span className="font-mono text-[10px] text-slate-400 shrink-0 mt-px w-[104px] whitespace-nowrap">
            {formatTime(ev.time)}
          </span>
          <span className={ev.alert ? "text-rose-700 font-semibold" : "text-slate-600"}>
            {ev.label}
          </span>
        </li>
      ))}
    </ol>
  );
}
