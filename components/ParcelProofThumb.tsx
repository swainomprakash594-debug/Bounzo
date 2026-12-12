import type { ParcelProof } from "@/lib/types";

/** Simulated bay-camera proof-of-condition thumbnail (light theme). */
export default function ParcelProofThumb({ proof }: { proof: ParcelProof }) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-emerald-300 bg-emerald-50 p-2.5">
      <svg
        viewBox="0 0 88 64"
        className="w-16 h-12 rounded-lg shrink-0 border border-slate-300 bg-slate-100"
        aria-label="Simulated bay camera photo proof"
      >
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
