"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function ProfileEditor({
  userId,
  initialName,
  initialUnits,
  initialWeight,
}: {
  userId: string;
  initialName: string;
  initialUnits: "metric" | "imperial";
  initialWeight: number | null;
}) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [units, setUnits] = useState(initialUnits);
  const [savingProfile, setSavingProfile] = useState(false);
  const [message, setMessage] = useState("");

  async function saveProfile() {
    const cleanName = name.trim();
    if (!cleanName || cleanName.length > 80) {
      setMessage("Escribe un nombre válido.");
      return;
    }
    setSavingProfile(true);
    setMessage("");
    const supabase = createClient();
    const { error } = await supabase
      .from("profiles")
      .update({ display_name: cleanName, unit_system: units })
      .eq("id", userId);
    setSavingProfile(false);
    setMessage(error ? "No se pudo guardar el perfil." : "Perfil guardado.");
    if (!error) router.refresh();
  }

  const inputClass = "field mt-1.5";

  return (
    <div className="flex flex-col gap-4">
      <section className="panel p-5 sm:p-6">
        <h2 className="section-title">Datos del perfil</h2>
        <label className="mt-4 block text-[13px] font-medium text-ink-mute">
          Nombre visible
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={80}
            className={inputClass}
          />
        </label>
        <label className="mt-4 block text-[13px] font-medium text-ink-mute">
          Unidades
          <select
            value={units}
            onChange={(event) =>
              setUnits(event.target.value as "metric" | "imperial")
            }
            className={inputClass}
          >
            <option value="metric">Métrico · kg</option>
            <option value="imperial">Imperial · lb</option>
          </select>
        </label>
        <button
          onClick={saveProfile}
          disabled={savingProfile}
          className="button-primary mt-5 w-full"
        >
          {savingProfile ? "Guardando…" : "Guardar perfil"}
        </button>
      </section>

      <Link
        href="/progress"
        className="panel flex min-h-14 items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-surface-2"
      >
        <span>
          <span className="block text-[15px] font-medium text-ink">Peso corporal</span>
          <span className="block text-[13px] text-ink-mute">
            {initialWeight != null ? `Último: ${initialWeight} kg · ` : ""}Registro y gráfica en Progreso
          </span>
        </span>
        <span className="text-ink-mute" aria-hidden>›</span>
      </Link>

      {message && (
        <p className="text-center text-sm text-ink-mute" role="status">
          {message}
        </p>
      )}
    </div>
  );
}
