"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./icons";

export function AppHeader() {
  const pathname = usePathname();
  // El modo entreno tiene su propia cabecera con el cronómetro.
  if (pathname.startsWith("/workout/")) return null;

  return (
      <header className="sticky top-0 z-20 flex items-center justify-between bg-bg/85 px-4 pb-2.5 pt-[calc(10px+env(safe-area-inset-top))] backdrop-blur-xl backdrop-saturate-150 sm:px-6">
        <Link
          href="/dashboard"
          className="flex min-h-11 items-center gap-2.5"
          aria-label="Training Log, inicio"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-ink text-white">
            <Icon name="technique" className="h-5 w-5" strokeWidth={2.2} />
          </span>
          <span className="text-[17px] font-semibold tracking-[-0.02em] text-ink">
            Training Log
          </span>
        </Link>
        <div className="flex items-center gap-1">
          <Link
            href="/exercises"
            aria-label="Técnica: biblioteca de ejercicios"
            className="flex h-11 w-11 items-center justify-center rounded-full text-ink-mute transition-colors hover:bg-surface-3 hover:text-ink"
          >
            <Icon name="technique" className="h-[22px] w-[22px]" />
          </Link>
          <Link
            href="/profile"
            aria-label="Perfil"
            className="flex h-11 w-11 items-center justify-center rounded-full text-ink-mute transition-colors hover:bg-surface-3 hover:text-ink"
          >
            <Icon name="profile" className="h-[22px] w-[22px]" />
          </Link>
        </div>
      </header>
  );
}
