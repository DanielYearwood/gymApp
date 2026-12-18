"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items: { href: string; label: string }[] = [
  { href: "/dashboard", label: "Hoy" },
  { href: "/routines", label: "Plan" },
  { href: "/progress", label: "Datos" },
  { href: "/history", label: "Diario" },
  { href: "/cocina", label: "Cocina" },
  { href: "/coach", label: "Coach" },
];

export function BottomNav() {
  const pathname = usePathname();

  if (pathname.startsWith("/workout/")) return null;

  return (
    <nav
      aria-label="Navegación principal"
      className="fixed inset-x-0 bottom-0 z-30 bg-bg pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto grid max-w-xl grid-cols-6 border-t-[1.5px] border-ink px-2">
        {items.map((item) => {
          const active =
            item.href === "/dashboard"
              ? pathname === item.href
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`relative flex min-h-[54px] items-center justify-center text-[11px] font-semibold uppercase tracking-[0.06em] transition-colors ${
                active ? "text-ink" : "text-ink-faint hover:text-ink"
              }`}
            >
              {active && (
                <span aria-hidden className="absolute inset-x-3 top-0 h-[3px] bg-ink" />
              )}
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
