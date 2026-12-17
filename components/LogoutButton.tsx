"use client";

import { useState } from "react";
import { logout } from "@/lib/auth";

// Solo cuenta como entreno sin terminar si hay algo apuntado: abrir un día
// y salir deja un borrador vacío que no merece bloquear el cierre de sesión.
function hasUnsavedWorkout() {
  try {
    return Object.keys(window.localStorage)
      .filter((k) => k.startsWith("gymapp:workout:"))
      .some((k) => {
        const draft = JSON.parse(window.localStorage.getItem(k) || "{}");
        const rows = Object.values(draft?.state ?? {}).flat() as any[];
        return rows.some(
          (r) => r?.done || r?.weight?.trim?.() || r?.reps?.trim?.() || r?.minutes?.trim?.(),
        );
      });
  } catch {
    return false;
  }
}

export function LogoutButton() {
  const [loading, setLoading] = useState(false);

  async function onClick() {
    if (
      hasUnsavedWorkout() &&
      !window.confirm("Tienes un entreno sin terminar en este móvil. Si cierras sesión se borrará. ¿Continuar?")
    )
      return;
    setLoading(true);
    try {
      await logout();
    } finally {
      // Navegación completa: vacía la caché de datos y el historial de la sesión.
      window.location.replace("/login");
    }
  }

  return (
    <button
      onClick={onClick}
      disabled={loading}
      className="min-h-12 w-full border border-danger text-[13px] font-semibold uppercase tracking-[0.12em] text-danger transition-colors hover:bg-danger-soft disabled:opacity-50"
    >
      {loading ? "Cerrando sesión…" : "Cerrar sesión"}
    </button>
  );
}
