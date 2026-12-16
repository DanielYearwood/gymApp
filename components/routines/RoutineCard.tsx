import Link from "next/link";
import type { RoutineListItem } from "@/lib/queries/routines";
import { Icon, IconTile } from "@/components/icons";

export function RoutineCard({ r }: { r: RoutineListItem }) {
  const ownerLabel = r.is_shared ? "Compartida" : r.is_active ? "Plan activo" : "Plan personal";
  return (
    <Link
      href={`/routines/${r.id}`}
      className="flex min-h-[72px] items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-2 active:bg-surface-3"
    >
      <IconTile name="plan" color={r.is_shared ? "#5e5ce6" : "#0a72e8"} />
      <div className="min-w-0 flex-1">
        <div className="truncate text-[15px] font-semibold text-ink">{r.name}</div>
        {r.description && (
          <p className="truncate text-[13px] text-ink-mute">{r.description}</p>
        )}
        <p className="mt-0.5 text-xs text-ink-mute">
          {ownerLabel} · {r.day_count} {r.day_count === 1 ? "día" : "días"}
        </p>
      </div>
      <Icon name="chevron" className="h-4 w-4 shrink-0 text-ink-faint" strokeWidth={2.2} />
    </Link>
  );
}
