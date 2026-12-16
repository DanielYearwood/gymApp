"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import {
  useAddExercise,
  useDeleteDay,
  useReorderExercises,
  useUpdateDay,
  type RoutineDay,
} from "@/lib/queries/routines";
import { SortableExerciseItem } from "./SortableExerciseItem";
import { ExercisePicker } from "./ExercisePicker";
import { syncRoutineDayName } from "@/lib/routine-day-name";

export function DaySection({
  routineId,
  day,
  readOnly = false,
}: {
  routineId: string;
  day: RoutineDay;
  readOnly?: boolean;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const reorder = useReorderExercises();
  const updateDay = useUpdateDay();
  const deleteDay = useDeleteDay();
  const addExercise = useAddExercise();

  const [name, setName] = useState(() =>
    syncRoutineDayName(day.name, day.position),
  );
  const [focus, setFocus] = useState(day.focus ?? "");
  const [picker, setPicker] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(
    () => setName(syncRoutineDayName(day.name, day.position)),
    [day.name, day.position],
  );
  useEffect(() => setFocus(day.focus ?? ""), [day.focus]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const items = day.routine_exercises.map((re) => re.id);
  const activeRe = day.routine_exercises.find((re) => re.id === activeId);

  function onDragEnd(e: DragEndEvent) {
    if (readOnly) return;
    setActiveId(null);
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIndex = items.indexOf(String(active.id));
    const newIndex = items.indexOf(String(over.id));
    if (oldIndex < 0 || newIndex < 0) return;
    reorder.mutate({
      routineId,
      dayId: day.id,
      orderedRowIds: arrayMove(items, oldIndex, newIndex),
    });
  }

  return (
    <section className="rounded-xl border border-border bg-surface p-4 shadow-card sm:p-5">
      <div className="mb-4 flex items-start justify-between gap-3 border-b border-border pb-4">
        <div className="min-w-0 flex-1">
          {readOnly ? <>
            <h2 className="text-2xl font-semibold tracking-[-0.025em] text-ink">{syncRoutineDayName(day.name, day.position)}</h2>
            {day.focus && <p className="mt-0.5 text-[13px] text-ink-mute">{day.focus}</p>}
          </> : <><input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => {
              const v = syncRoutineDayName(name, day.position);
              setName(v);
              if (v && v !== day.name)
                updateDay.mutate({ routineId, dayId: day.id, name: v });
            }}
            className="w-full bg-transparent text-2xl font-semibold tracking-[-0.025em] text-ink outline-none"
          />
          <input
            value={focus}
            onChange={(e) => setFocus(e.target.value)}
            onBlur={() => {
              const v = focus.trim();
              if (v !== (day.focus ?? ""))
                updateDay.mutate({
                  routineId,
                  dayId: day.id,
                  focus: v || null,
                });
            }}
            placeholder="Enfoque (opcional)"
            className="mt-0.5 w-full bg-transparent text-[13px] text-ink-mute outline-none placeholder:text-ink-faint"
          /></>}
        </div>
        {!readOnly && <div className="flex shrink-0 flex-col items-end gap-1.5">
          <Link
            href={`/workout/${day.id}`}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-accent px-3 text-xs font-bold text-accent-ink shadow-glow transition active:translate-y-px"
          >
            ▶ Entrenar
          </Link>
          <button
            onClick={async () => {
              if (!window.confirm("¿Borrar este día?")) return;
              try {
                await deleteDay.mutateAsync({ routineId, dayId: day.id });
              } catch {
                window.alert("No se pudo borrar el día.");
              }
            }}
            className="min-h-8 text-xs font-semibold text-ink-mute transition hover:text-danger"
          >
            Borrar
          </button>
        </div>}
      </div>

      {day.routine_exercises.length === 0 ? (
        <p className="py-4 text-center text-sm text-ink-faint">
          Sin ejercicios todavía.
        </p>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={(e: DragStartEvent) => setActiveId(String(e.active.id))}
          onDragEnd={onDragEnd}
          onDragCancel={() => setActiveId(null)}
        >
          <SortableContext items={items} strategy={verticalListSortingStrategy}>
            <div className="flex flex-col border-t border-border">
              {day.routine_exercises.map((re) => (
                <SortableExerciseItem
                  key={re.id}
                  routineId={routineId}
                  dayId={day.id}
                  re={re}
                  readOnly={readOnly}
                />
              ))}
            </div>
          </SortableContext>
          {mounted &&
            createPortal(
              <DragOverlay>
                {activeRe ? (
                  <div className="rounded-xl border border-border bg-surface p-3 text-sm font-semibold text-ink shadow-card">
                    {activeRe.exercise?.name_es ?? activeRe.exercise?.name ?? "Ejercicio"}
                  </div>
                ) : null}
              </DragOverlay>,
              document.body,
            )}
        </DndContext>
      )}

      {!readOnly && <button
        onClick={() => setPicker(true)}
        className="mt-4 min-h-11 w-full rounded-lg border border-dashed border-border py-2.5 text-xs font-semibold text-ink-mute transition hover:border-accent-press hover:text-accent-press"
      >
        + Añadir ejercicio
      </button>}

      {!readOnly && <ExercisePicker
        open={picker}
        title="Añadir ejercicio"
        onClose={() => setPicker(false)}
        onPick={(exerciseId) =>
          addExercise.mutateAsync({
            routineId,
            dayId: day.id,
            exerciseId,
            position: day.routine_exercises.length,
          })
        }
      />}
    </section>
  );
}
