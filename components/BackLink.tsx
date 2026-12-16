"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Icon } from "./icons";

const PREV_KEY = "gymapp:prev-path";
const CURR_KEY = "gymapp:curr-path";

/**
 * Recuerda la pantalla anterior dentro de la app. Se monta una vez en el layout.
 */
export function NavTracker() {
  const pathname = usePathname();
  useEffect(() => {
    try {
      const curr = sessionStorage.getItem(CURR_KEY);
      if (curr && curr !== pathname) sessionStorage.setItem(PREV_KEY, curr);
      sessionStorage.setItem(CURR_KEY, pathname);
    } catch {
      /* sin sessionStorage */
    }
  }, [pathname]);
  return null;
}

/**
 * Enlace de "volver". Si la pantalla anterior es justo el destino, retrocede en
 * el historial (así el gesto atrás del móvil no entra en bucle). Si no (enlace
 * directo, app recién abierta), navega sustituyendo la entrada actual.
 */
export function BackLink({ href, label }: { href: string; label: string }) {
  const router = useRouter();
  const pathname = usePathname();
  return (
    <Link
      href={href}
      replace
      onClick={(e) => {
        try {
          const prev = sessionStorage.getItem(PREV_KEY);
          if (prev && prev === href.split("?")[0] && prev !== pathname && window.history.length > 1) {
            e.preventDefault();
            router.back();
          }
        } catch {
          /* usa el enlace normal */
        }
      }}
      className="-ml-1.5 inline-flex min-h-11 items-center gap-0.5 self-start pr-2 text-[15px] font-medium text-signal"
    >
      <Icon name="back" className="h-5 w-5" strokeWidth={2.2} />
      {label}
    </Link>
  );
}
