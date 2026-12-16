"use client";

import { useEffect, useState } from "react";
import {
  useUpdateRoutineExercise,
  type RoutineExercise,
} from "@/lib/queries/routines";

const numCls =
  "h-10 w-14 rounded-lg bg-surface-3 px-1 text-center text-[16px] font-medium tabular-nums text-ink outline-none transition-colors focus:bg-surface focus:shadow-focusring";

export function InlineSetsReps({
  routineId,
  dayId,
  re,
}: {
  routineId: string;
  dayId: string;
  re: RoutineExercise;
}) {
  const update = useUpdateRoutineExercise();
  const [sets, setSets] = useState(re.target_sets?.toString() ?? "");
  const [rmin, setRmin] = useState(re.target_reps_min?.toString() ?? "");
  const [rmax, setRmax] = useState(re.target_reps_max?.toString() ?? "");
  const [notes, setNotes] = useState(re.notes ?? "");

  useEffect(() => setSets(re.target_sets?.toString() ?? ""), [re.target_sets]);
  useEffect(() => setRmin(re.target_reps_min?.toString() ?? ""), [re.target_reps_min]);
  useEffect(() => setRmax(re.target_reps_max?.toString() ?? ""), [re.target_reps_max]);
  useEffect(() => setNotes(re.notes ?? ""), [re.notes]);

  const toNum = (v: string, min: number, max: number) => {
    const n = Number.parseInt(v, 10);
    return Number.isFinite(n) && n >= min && n <= max ? n : null;
  };
  const save = (
    patch: Partial<
      Pick<
        RoutineExercise,
        "target_sets" | "target_reps_min" | "target_reps_max" | "notes"
      >
    >,
  ) => update.mutate({ routineId, dayId, rowId: re.id, patch });

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
      <input
        inputMode="numeric"
        value={sets}
        onChange={(e) => setSets(e.target.value)}
        onBlur={() => save({ target_sets: toNum(sets, 1, 20) })}
        placeholder="—"
        aria-label="Series"
        className={numCls}
      />
      <span className="text-[13px] text-ink-faint">×</span>
      <input
        inputMode="numeric"
        value={rmin}
        onChange={(e) => setRmin(e.target.value)}
        onBlur={() => save({ target_reps_min: toNum(rmin, 1, 1000) })}
        placeholder="—"
        aria-label="Reps mínimas"
        className={numCls}
      />
      <span className="text-[13px] text-ink-faint">–</span>
      <input
        inputMode="numeric"
        value={rmax}
        onChange={(e) => setRmax(e.target.value)}
        onBlur={() => save({ target_reps_max: toNum(rmax, 1, 1000) })}
        placeholder="—"
        aria-label="Reps máximas"
        className={numCls}
      />
      <span className="text-xs text-ink-faint">
        series · reps
      </span>
      <input
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        onBlur={() => save({ notes: notes.trim() === "" ? null : notes.trim() })}
        placeholder="Notas…"
        className="min-h-10 min-w-0 flex-1 basis-full rounded-lg bg-surface-3 px-3 py-2 text-[16px] text-ink outline-none transition-colors placeholder:text-ink-faint focus:bg-surface focus:shadow-focusring sm:text-[14px]"
      />
    </div>
  );
}
