"use client";

import { useState } from "react";
import { logout } from "@/lib/auth";

export function LogoutButton() {
  const [loading, setLoading] = useState(false);

  async function onClick() {
    if (
      Object.keys(window.localStorage).some((k) => k.startsWith("gymapp:workout:")) &&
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
      className="panel min-h-12 w-full text-[15px] font-medium text-danger transition-colors hover:bg-danger-soft disabled:opacity-50"
    >
      {loading ? "Cerrando sesión…" : "Cerrar sesión"}
    </button>
  );
}
