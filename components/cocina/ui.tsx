"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { Recipe } from "@/lib/queries/cocina";
import { MEAL_LABEL, TAG_LABEL } from "@/lib/cocina/labels";

export function Chip({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={
        selected
          ? "inline-flex min-h-9 shrink-0 items-center border border-ink bg-ink px-3.5 text-[13px] font-semibold text-accent-ink active:translate-y-px"
          : "inline-flex min-h-9 shrink-0 items-center border border-border-strong px-3.5 text-[13px] font-medium text-ink hover:border-ink active:translate-y-px"
      }
    >
      {children}
    </button>
  );
}

const TABS = [
  { href: "/cocina", label: "Recetas" },
  { href: "/cocina/despensa", label: "Despensa" },
  { href: "/cocina/lista", label: "Lista" },
];

/** Subnavegación de la sección Cocina. */
export function CocinaTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label="Cocina" className="grid grid-cols-3 border-b border-border">
      {TABS.map((t) => {
        const active =
          t.href === "/cocina"
            ? pathname === "/cocina" || /^\/cocina\/(?!despensa|lista)/.test(pathname)
            : pathname.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={`relative py-3 text-center text-[13px] font-semibold uppercase tracking-[0.08em] ${
              active ? "text-ink" : "text-ink-faint hover:text-ink"
            }`}
          >
            {t.label}
            {active && <span aria-hidden className="absolute inset-x-6 bottom-[-1px] h-[3px] bg-ink" />}
          </Link>
        );
      })}
    </nav>
  );
}

/** Aviso cuando algo no se ha podido cargar o guardar. */
export function ErrorNote({ error, children }: { error: unknown; children: React.ReactNode }) {
  if (!error) return null;
  const noHousehold = error instanceof Error && error.message === "Sin hogar asignado";
  return (
    <p role="alert" className="border-l-2 border-danger pl-3 text-[14px] text-danger">
      {noHousehold ? "Tu usuario no está en ningún hogar todavía." : children}
    </p>
  );
}

/** Imagen con fondo neutro: si no carga, queda el bloque liso (sin icono roto). */
export function RecipeImage({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = failedSrc === src;
  return (
    <div className={`overflow-hidden bg-surface-3 ${className}`}>
      {!failed && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onError={() => setFailedSrc(src)}
          className="h-full w-full object-cover"
        />
      )}
    </div>
  );
}

export function formatMinutes(m: number) {
  if (m < 60) return `${m} min`;
  if (m < 24 * 60) return `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`;
  const d = Math.round(m / (24 * 60));
  return `${d} día${d === 1 ? "" : "s"}`;
}

export function recipeMeta(r: Pick<Recipe, "minutes" | "difficulty">) {
  return `${formatMinutes(r.minutes)} · ${r.difficulty === "sencilla" ? "Sencilla" : "Elaborada"}`;
}

export function RecipeCard({
  recipe,
  photo,
  footer,
  compact = false,
}: {
  recipe: Recipe;
  photo?: string;
  footer?: React.ReactNode;
  compact?: boolean;
}) {
  const tag = recipe.tags.find((t) => TAG_LABEL[t]) ?? null;
  return (
    <article className={`flex flex-col ${compact ? "w-[168px] shrink-0" : ""}`}>
      <Link href={`/cocina/${recipe.id}`} className="group flex flex-col">
        <RecipeImage src={photo ?? recipe.image_url} alt="" className="aspect-[4/3] w-full rounded-sm" />
        <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">
          {[recipe.meal === "comida" && tag ? null : MEAL_LABEL[recipe.meal], tag && TAG_LABEL[tag]]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <h3 className="mt-0.5 font-display text-[18px] leading-[1.2] text-ink group-hover:underline">
          {recipe.title_es}
        </h3>
        <p className="mt-1 text-[13px] text-ink-mute">{recipeMeta(recipe)}</p>
      </Link>
      {footer}
    </article>
  );
}
