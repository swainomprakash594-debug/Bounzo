"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/customer", label: "Customer", icon: "📦" },
  { href: "/lockers", label: "Lockers", icon: "📍" },
  { href: "/kiosk", label: "Kiosk", icon: "🔓" },
  { href: "/courier", label: "Courier", icon: "🚚" },
  { href: "/ops", label: "Ops", icon: "📊" },
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function DesktopNav() {
  const pathname = usePathname() ?? "";
  return (
    <nav
      aria-label="Bounzo roles"
      className="hidden md:flex flex-1 min-w-0 flex-wrap justify-end items-center gap-1.5 py-0.5"
    >
      {LINKS.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          aria-current={isActive(pathname, link.href) ? "page" : undefined}
          className={
            isActive(pathname, link.href)
              ? "px-3.5 py-2 rounded-xl text-sm font-bold bg-amber-400 text-[#0F1E3D] transition"
              : "px-3.5 py-2 rounded-xl text-sm font-bold text-slate-200 hover:bg-white/10 transition"
          }
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}

export function MobileBottomNav() {
  const pathname = usePathname() ?? "";
  return (
    <nav
      aria-label="Bounzo mobile navigation"
      className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 md:hidden pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 max-w-xl mx-auto px-1.5 py-1.5">
        {LINKS.map((link) => {
          const active = isActive(pathname, link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={`min-h-[52px] rounded-xl flex flex-col items-center justify-center gap-0.5 transition active:scale-[0.97] ${
                active
                  ? "bg-amber-400 text-[#0F1E3D] font-extrabold"
                  : "text-slate-500 font-semibold"
              }`}
            >
              <span aria-hidden className="text-lg leading-none">
                {link.icon}
              </span>
              <span className="text-[10px] leading-none">{link.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
