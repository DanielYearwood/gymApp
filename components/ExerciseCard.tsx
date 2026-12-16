import Link from "next/link";
import type { ExerciseListItem } from "@/lib/queries/exercises";
import { esMuscle, esEquipment } from "@/lib/i18n";

export function ExerciseCard({ ex }: { ex: ExerciseListItem }) {
  const meta = esMuscle(ex.primary_muscles?.[0]) || esEquipment(ex.equipment);

  return (
    <Link
      href={`/exercises/${encodeURIComponent(ex.slug)}`}
      className="group relative flex flex-col overflow-hidden rounded-xl border border-border bg-surface transition-shadow hover:shadow-[0_2px_3px_-1px_rgba(0,0,0,0.1),0_0_0_1px_rgba(25,28,33,0.08)]"
    >
      <div className="aspect-square overflow-hidden border-b border-border bg-surface-3">
        {ex.image_start && (
          <img
            src={ex.image_start}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover"
          />
        )}
      </div>
      <div className="flex min-h-[86px] flex-col gap-1 p-3">
        <div className="line-clamp-2 text-[15px] font-medium leading-snug text-ink">
          {ex.name_es ?? ex.name}
        </div>
        <div className="mt-auto pt-1 text-[13px] text-ink-mute">
          {meta}
        </div>
      </div>
    </Link>
  );
}
