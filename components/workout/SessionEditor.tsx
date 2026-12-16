"use client";

import { BackLink } from "@/components/BackLink";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  useDeleteSession,
  useDeleteSetLog,
  useSessionDetail,
  useUpdateSetLog,
  type SessionSetRow,
} from "@/lib/queries/workouts";

function fmtDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("es-ES", {
    weekday: "long",
    day: "2-digit",
    month: "long",
  });
}

const inp =
  "min-h-11 w-full rounded-lg bg-surface-3 px-1 text-center text-[16px] font-medium tabular-nums text-ink outline-none transition-colors placeholder:text-ink-faint focus:bg-surface focus:shadow-focusring";
const head = "text-center text-xs font-medium text-ink-mute";

export function SessionEditor({ id }: { id: string }) {
  const router = useRouter();
  const { data, isLoading, error } = useSessionDetail(id);
  const delSession = useDeleteSession();

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <div className="h-8 w-40 animate-pulse rounded bg-surface-3" />
        <div className="h-40 animate-pulse rounded-lg bg-surface-3" />
      </div>
    );
  }
  if (error || !data) {
    return (
      <div className="flex flex-col gap-4">
        <BackLink href="/history" label="Diario" />
        <p className="text-sm text-danger">No se pudo cargar la sesión.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex min-h-11 items-center justify-between">
        <BackLink href="/history" label="Diario" />
        <button
          onClick={async () => {
            if (window.confirm("¿Borrar esta sesión entera? No se puede deshacer.")) {
              try {
                await delSession.mutateAsync(data.id);
                router.replace("/history");
              } catch {
                window.alert("No se pudo borrar la sesión.");
              }
            }
          }}
          className="min-h-11 px-2 text-[15px] font-medium text-danger"
        >
          Borrar sesión
        </button>
      </div>

      <div className="-mt-4">
        <p className="kicker">{data.routineName ?? "Sesión"}</p>
        <h1 className="page-title">
          {data.dayName ?? "Sesión"}
        </h1>
        <p className="mt-1 text-[15px] text-ink-mute first-letter:uppercase">
          {fmtDate(data.performed_at)}
        </p>
      </div>

      <div className="flex flex-col gap-4">
        {data.exercises.map((ex) => {
          const isCardio = ex.category === "cardio";
          return (
            <section
              key={ex.exerciseId}
              className="panel p-4 sm:p-5"
            >
              <div className="mb-3 text-[17px] font-semibold leading-snug text-ink">
                {ex.name}
              </div>
              {!isCardio && (
                <div className="mb-1 grid grid-cols-[22px_1fr_1fr_1fr_40px] items-center gap-2 px-1">
                  <span className="text-center text-xs text-ink-faint">
                    #
                  </span>
                  <span className={head}>Kg</span>
                  <span className={head}>Reps</span>
                  <span className={head}>RPE</span>
                  <span />
                </div>
              )}
              <div className="flex flex-col gap-2">
                {ex.sets.map((s) => (
                  <EditableSet
                    key={s.id}
                    sessionId={data.id}
                    set={s}
                    isCardio={isCardio}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function EditableSet({
  sessionId,
  set,
  isCardio,
}: {
  sessionId: string;
  set: SessionSetRow;
  isCardio: boolean;
}) {
  const update = useUpdateSetLog();
  const delSet = useDeleteSetLog();
  const [weight, setWeight] = useState(set.weight_kg?.toString() ?? "");
  const [reps, setReps] = useState(set.reps?.toString() ?? "");
  const [rpe, setRpe] = useState(set.rpe?.toString() ?? "");
  const [mins, setMins] = useState(
    set.duration_seconds != null ? String(Math.round(set.duration_seconds / 60)) : "",
  );

  const numF = (v: string) => {
    const n = parseFloat(v.replace(",", "."));
    return Number.isFinite(n) ? n : null;
  };
  const numI = (v: string) => {
    const n = parseInt(v, 10);
    return Number.isFinite(n) ? n : null;
  };
  const save = (patch: Partial<SessionSetRow>) =>
    update.mutate({ sessionId, setId: set.id, patch });

  const DeleteBtn = (
    <button
      onClick={() => {
        if (window.confirm(`¿Borrar la serie ${set.set_number}?`))
          delSet.mutate({ sessionId, setId: set.id });
      }}
      aria-label={`Borrar serie ${set.set_number}`}
      className="flex h-10 w-10 items-center justify-center rounded-full text-lg text-ink-mute transition-colors hover:bg-danger-soft hover:text-danger"
    >
      ×
    </button>
  );

  if (isCardio) {
    return (
      <div className="flex items-center gap-2">
        <span className="w-6 text-center text-[13px] tabular-nums text-ink-faint">
          {set.set_number}
        </span>
        <input
          inputMode="numeric"
          value={mins}
          onChange={(e) => setMins(e.target.value)}
          onBlur={() => {
            const m = numI(mins);
            save({ duration_seconds: m != null ? m * 60 : null });
          }}
          className="min-h-11 w-20 rounded-lg bg-surface-3 px-2 text-center text-[16px] font-medium tabular-nums text-ink outline-none focus:bg-surface focus:shadow-focusring"
        />
        <span className="text-xs text-ink-mute">
          min
        </span>
        <span className="ml-auto">{DeleteBtn}</span>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-[22px_1fr_1fr_1fr_40px] items-center gap-2">
      <span className="text-center text-[13px] tabular-nums text-ink-faint">
        {set.set_number}
      </span>
      <input
        inputMode="decimal"
        value={weight}
        onChange={(e) => setWeight(e.target.value)}
        onBlur={() => save({ weight_kg: numF(weight) })}
        placeholder="—"
        className={inp}
      />
      <input
        inputMode="numeric"
        value={reps}
        onChange={(e) => setReps(e.target.value)}
        onBlur={() => save({ reps: numI(reps) })}
        placeholder="—"
        className={inp}
      />
      <input
        inputMode="decimal"
        value={rpe}
        onChange={(e) => setRpe(e.target.value)}
        onBlur={() => save({ rpe: numF(rpe) })}
        placeholder="—"
        className={inp}
      />
      {DeleteBtn}
    </div>
  );
}
