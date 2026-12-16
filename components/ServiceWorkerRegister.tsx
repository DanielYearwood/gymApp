"use client";

import { useEffect } from "react";

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") {
      // En desarrollo los ficheros de /_next/static no cambian de nombre: el SW
      // serviría código viejo. Se quita cualquier SW registrado antes.
      navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => r.unregister()));
      return;
    }
    navigator.serviceWorker.register("/sw.js").catch(() => {
      /* sin SW la app sigue funcionando online */
    });
  }, []);
  return null;
}
