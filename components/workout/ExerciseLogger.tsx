"use client";

import Link from "next/link";
import type { WorkoutExercise } from "@/lib/queries/workouts";
import { exerciseDetailHref } from "@/lib/navigation";

export type SetRow = {
  weight: string;
  reps: string;
  rpe: string;
  minutes: string;
  done: boolean;
  /** Lo que hiciste la última vez en esta serie: se muestra como referencia. */
  prev?: { weight: string; reps: string; rpe: string; minutes?: string };
};

const inp =
  "min-h-11 w-full rounded-lg bg-surface-3 px-1 text-center text-[16px] font-medium tabular-nums text-ink outline-none transition-colors placeholder:text-ink-faint focus:bg-surface focus:shadow-focusring";
const head = "text-center text-xs font-medium text-ink-mute";
const grid = "grid grid-cols-[22px_1fr_1fr_1fr_44px] items-center gap-2";

export function ExerciseLogger({
  ex,
  rows,
  onChange,
  returnTo,
}: {
  ex: WorkoutExercise;
  rows: SetRow[];
  onChange: (rows: SetRow[]) => void;
  returnTo: string;
}) {
  const name = ex.name_es ?? ex.name;
  const isCardio = ex.category === "cardio";
  const reps =
    ex.target_reps_min != null
      ? ex.target_reps_max != null
        ? `${ex.target_reps_min}-${ex.target_reps_max}`
        : `${ex.target_reps_min}`
      : null;
  const target = ex.target_sets
    ? `${ex.target_sets} series${reps ? ` · ${reps} reps` : ""}`
    : null;

  const update = (i: number, patch: Partial<SetRow>) =>
    onChange(rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

  // Marcar una serie vacía como hecha copia lo de la última vez (un toque si
  // repites cargas). Desmarcar no borra lo escrito.
  const toggleDone = (i: number) => {
    const r = rows[i];
    if (!r.done && !r.weight.trim() && !r.reps.trim() && r.prev) {
      update(i, { done: true, weight: r.prev.weight, reps: r.prev.reps, rpe: r.rpe || r.prev.rpe });
    } else {
      update(i, { done: !r.done });
    }
  };

  const Header = (
    <div className="mb-3 flex items-center gap-3">
      <Link
        href={ex.slug ? exerciseDetailHref(ex.slug, returnTo) : "#"}
        className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-3"
      >
        {ex.image_start && (
          <img src={ex.image_start} alt="" className="h-full w-full object-cover" />
        )}
      </Link>
      <div className="min-w-0">
        <div className="line-clamp-2 text-[17px] font-semibold leading-snug text-ink">
          {name}
        </div>
        {(target || isCardio) && (
          <div className="text-[13px] text-ink-mute">
            {isCardio ? "Cardio · duración" : target}
          </div>
        )}
      </div>
    </div>
  );

  if (isCardio) {
    const row = rows[0] ?? {
      weight: "",
      reps: "",
      rpe: "",
      minutes: "",
      done: false,
    };
    return (
      <section className="panel p-4">
        {Header}
        {ex.notes && <p className="mb-3 rounded-lg bg-surface-2 px-3 py-2 text-[13px] leading-5 text-ink-mute">{ex.notes}</p>}
        <div className="flex items-center gap-3">
          <input
            inputMode="numeric"
            value={row.minutes}
            onChange={(e) => onChange([{ ...row, minutes: e.target.value }])}
            placeholder={row.prev?.minutes || "—"}
            aria-label="Minutos"
            className="min-h-11 w-20 rounded-lg bg-surface-3 px-2 py-2 text-center text-[16px] font-medium tabular-nums text-ink outline-none focus:border-signal focus:shadow-focusring"
          />
          <span className="text-[13px] text-ink-mute">
            minutos
          </span>
          <button
            onClick={() =>
              onChange([
                !row.done && !row.minutes.trim() && row.prev?.minutes
                  ? { ...row, done: true, minutes: row.prev.minutes }
                  : { ...row, done: !row.done },
              ])
            }
            aria-label="Marcar hecho"
            className={`ml-auto flex h-11 w-11 items-center justify-center rounded-full text-[17px] font-semibold transition-colors ${
              row.done ? "bg-success text-white" : "bg-surface-3 text-ink-mute hover:text-ink"
            }`}
          >
            ✓
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="panel p-4 sm:p-5">
      {Header}
      {ex.notes && <p className="mb-3 rounded-lg bg-surface-2 px-3 py-2 text-[13px] leading-5 text-ink-mute">{ex.notes}</p>}

      <div className={`${grid} mb-1 px-1`}>
        <span className="text-center text-xs text-ink-faint">
          #
        </span>
        <span className={head}>Kg</span>
        <span className={head}>Reps</span>
        <span className={head}>RPE</span>
        <span />
      </div>

      <div className="flex flex-col gap-2">
        {rows.map((r, i) => (
          <div
            key={i}
            className={`${grid} rounded-lg p-1 transition-colors ${r.done ? "bg-success-soft" : ""}`}
          >
            <span className="text-center text-[13px] font-medium tabular-nums text-ink-mute">
              {i + 1}
            </span>
            <input
              inputMode="decimal"
              value={r.weight}
              onChange={(e) => update(i, { weight: e.target.value })}
              placeholder={r.prev?.weight || "—"}
              aria-label={`Serie ${i + 1}: kilos`}
              className={inp}
            />
            <input
              inputMode="numeric"
              value={r.reps}
              onChange={(e) => update(i, { reps: e.target.value })}
              placeholder={r.prev?.reps || "—"}
              aria-label={`Serie ${i + 1}: repeticiones`}
              className={inp}
            />
            <input
              inputMode="decimal"
              value={r.rpe}
              onChange={(e) => update(i, { rpe: e.target.value })}
              placeholder={r.prev?.rpe || "—"}
              aria-label={`Serie ${i + 1}: RPE`}
              className={inp}
            />
            <button
              onClick={() => toggleDone(i)}
              aria-label="Marcar serie hecha"
              className={`flex h-11 w-11 items-center justify-center rounded-full text-[17px] font-semibold transition-colors ${
                r.done ? "bg-success text-white" : "bg-surface-3 text-ink-mute hover:text-ink"
              }`}
            >
              ✓
            </button>
          </div>
        ))}
      </div>

      <div className="mt-2.5 flex justify-between">
        <button
          onClick={() =>
            onChange([
              ...rows,
              {
                weight: "",
                reps: "",
                rpe: "",
                minutes: "",
                done: false,
                prev: (() => {
                  const last = rows[rows.length - 1];
                  if (!last) return undefined;
                  const w = last.weight || last.prev?.weight || "";
                  const r = last.reps || last.prev?.reps || "";
                  return w || r ? { weight: w, reps: r, rpe: "" } : undefined;
                })(),
              },
            ])
          }
          className="min-h-11 px-1 text-[15px] font-medium text-signal"
        >
          + Serie
        </button>
        {rows.length > 1 && (
          <button
            onClick={() => onChange(rows.slice(0, -1))}
            className="min-h-11 px-1 text-[15px] font-medium text-ink-mute hover:text-danger"
          >
            − Serie
          </button>
        )}
      </div>
    </section>
  );
}
