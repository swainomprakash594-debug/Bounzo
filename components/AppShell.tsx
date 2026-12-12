"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const LINKS = [
  { href: "/customer", label: "Customer" },
  { href: "/lockers", label: "Lockers" },
  { href: "/kiosk", label: "Kiosk" },
  { href: "/courier", label: "Courier" },
  { href: "/ops", label: "Ops" },
];

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "";

  return (
    <div className="min-h-full flex flex-col bg-slate-50">
      <header className="bg-[#0F1E3D] text-white sticky top-0 z-40 shadow">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-4">
          <Link href="/customer" className="flex items-center gap-2.5 shrink-0">
            <span className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shrink-0 p-0.5 shadow">
              <Image
                src="/logo-mark.png"
                alt="Bounzo logo"
                width={42}
                height={38}
                className="h-full w-auto object-contain"
                priority
              />
            </span>
            <span className="leading-none">
              <span className="block font-extrabold text-lg tracking-tight">
                Bounzo{" "}
                <span className="align-middle text-[10px] font-bold px-1.5 py-0.5 rounded bg-white/15 text-amber-300">
                  24/7
                </span>
              </span>
              <span className="block text-[11px] text-slate-300 mt-0.5">
                Smart lockers for delivery &amp; returns
              </span>
            </span>
          </Link>
          <nav
            aria-label="Bounzo roles"
            className="flex flex-1 min-w-0 flex-wrap justify-end items-center gap-1.5 py-0.5"
          >
            {LINKS.map((link) => {
              const active =
                pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`px-3.5 py-2 rounded-xl text-sm font-bold transition ${
                    active
                      ? "bg-amber-400 text-[#0F1E3D]"
                      : "text-slate-200 hover:bg-white/10"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
          <span className="hidden md:inline-flex shrink-0 px-2.5 py-1 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30 text-[10px] font-bold uppercase tracking-wide">
            Demo Sim
          </span>
        </div>
      </header>
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-8">{children}</main>
      <footer className="border-t border-slate-200 bg-white">
        <p className="max-w-6xl mx-auto px-4 py-3 text-[11px] text-slate-500">
          Bounzo — HackOdisha 6.0 · Team 404_DUO · Simulated demo data
        </p>
      </footer>
    </div>
  );
}
