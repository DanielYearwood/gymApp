"use client";

import Link from "next/link";
import { Icon } from "@/components/icons";
import { useDeleteSession, useSessions } from "@/lib/queries/workouts";
import { PageIntro } from "@/components/PageIntro";

function fmt(iso: string) {
  const d = new Date(iso);
  return (
    d.toLocaleDateString("es-ES", { day: "2-digit", month: "short" }) +
    " · " +
    d.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })
  );
}

export default function HistoryPage() {
  const { data, isLoading, error } = useSessions();
  const del = useDeleteSession();

  return (
    <div className="flex flex-col gap-8">
      <PageIntro
        title="Diario"
        count={data ? data.length : "—"}
        countLabel={data && data.length === 1 ? "sesión" : "sesiones"}
        description="Tus entrenamientos guardados. Toca uno para revisarlo o corregirlo."
      />

      {error && (
        <p className="text-sm text-danger">No se pudo cargar el historial.</p>
      )}

      {isLoading ? (
        <div className="panel divide-y divide-border overflow-hidden">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-[72px] animate-pulse bg-surface-2" />
          ))}
        </div>
      ) : data && data.length > 0 ? (
        <div className="panel divide-y divide-border overflow-hidden">
          {data.map((s) => (
            <div key={s.id} className="flex items-center gap-2 pr-2">
              <Link
                href={`/history/${s.id}`}
                className="flex min-h-[68px] min-w-0 flex-1 items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-2 active:bg-surface-3"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-semibold text-ink">
                    {s.dayName ?? "Sesión"}
                  </span>
                  <span className="mt-0.5 block truncate text-[13px] text-ink-mute">
                    {fmt(s.performed_at)} · {s.setCount}{" "}
                    {s.setCount === 1 ? "serie" : "series"}
                    {s.duration_seconds && s.duration_seconds >= 60
                      ? ` · ${Math.round(s.duration_seconds / 60)} min`
                      : ""}
                  </span>
                </span>
                <Icon name="chevron" className="h-4 w-4 shrink-0 text-ink-faint" strokeWidth={2.2} />
              </Link>
              <button
                onClick={async () => {
                  if (!window.confirm(`¿Borrar la sesión «${s.dayName ?? "Sesión"}» del ${fmt(s.performed_at)}? No se puede deshacer.`)) return;
                  try {
                    await del.mutateAsync(s.id);
                  } catch {
                    window.alert("No se pudo borrar la sesión.");
                  }
                }}
                aria-label="Borrar sesión"
                className="h-10 shrink-0 rounded-md px-2 text-[13px] text-ink-mute transition-colors hover:bg-danger-soft hover:text-danger"
              >
                Borrar
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="panel p-8 text-center">
          <p className="text-ink-mute">Aún no has registrado ninguna sesión.</p>
          <Link
            href="/routines"
            className="button-primary mt-5"
          >
            Ir a entrenar
          </Link>
        </div>
      )}
    </div>
  );
}
