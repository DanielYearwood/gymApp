"use client";

import { useMemo, useState } from "react";
import { PageIntro } from "@/components/PageIntro";
import { CocinaTabs, ErrorNote } from "@/components/cocina/ui";
import { CATEGORY_LABEL, CATEGORY_ORDER } from "@/lib/cocina/labels";
import { buildIndex, resolve } from "@/lib/cocina/match";
import {
  useAddShopping,
  useClearDone,
  useIngredients,
  useRecipes,
  useShopping,
  useToggleShopping,
  type ShoppingItem,
} from "@/lib/queries/cocina";

type Line = { key: string; text: string; items: ShoppingItem[] };

/** Junta en una línea el mismo ingrediente pedido por varias recetas. */
function toLines(items: ShoppingItem[]): Line[] {
  const m = new Map<string, Line>();
  for (const it of items) {
    const key = it.ingredient_id ?? it.id;
    const line = m.get(key);
    if (line) line.items.push(it);
    else m.set(key, { key, text: it.text, items: [it] });
  }
  return [...m.values()];
}

export default function ListaPage() {
  const shopping = useShopping();
  const ingredients = useIngredients();
  const recipes = useRecipes();
  const add = useAddShopping();
  const toggle = useToggleShopping();
  const clearDone = useClearDone();
  const [text, setText] = useState("");

  const byId = useMemo(() => new Map((ingredients.data ?? []).map((i) => [i.id, i])), [ingredients.data]);
  const index = useMemo(() => buildIndex(ingredients.data ?? []), [ingredients.data]);
  const recipeTitle = useMemo(
    () => new Map((recipes.data ?? []).map((r) => [r.id, r.title_es])),
    [recipes.data],
  );

  const pending = useMemo(() => toLines((shopping.data ?? []).filter((i) => !i.done)), [shopping.data]);
  const done = useMemo(() => toLines((shopping.data ?? []).filter((i) => i.done)), [shopping.data]);

  const groups = useMemo(() => {
    const g = new Map<string, Line[]>();
    for (const line of pending) {
      const cat = byId.get(line.key)?.category ?? "otros";
      g.set(cat, [...(g.get(cat) ?? []), line]);
    }
    return CATEGORY_ORDER.filter((c) => g.has(c)).map((c) => ({ cat: c, lines: g.get(c)! }));
  }, [pending, byId]);

  const submit = () => {
    const t = text.trim();
    if (!t) return;
    const id = resolve(index, t);
    add.mutate([{ ingredient_id: id ?? undefined, text: id ? byId.get(id)!.name_es : t }], {
      onSuccess: () => setText((now) => (now.trim() === t ? "" : now)),
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <PageIntro
        title="Lista de la compra"
        description="Compartida entre los dos."
        count={shopping.data ? pending.length : "—"}
        countLabel="pendientes"
      />
      <CocinaTabs />

      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Añadir a mano…"
          aria-label="Añadir a la lista"
          className="field flex-1"
        />
        <button type="submit" className="button-primary" disabled={!text.trim() || add.isPending}>
          Añadir
        </button>
      </form>

      <ErrorNote error={add.error ?? toggle.error ?? clearDone.error}>
        No se ha podido guardar. Inténtalo otra vez.
      </ErrorNote>
      <ErrorNote error={shopping.error}>No se ha podido cargar la lista. Comprueba la conexión.</ErrorNote>

      {shopping.data && pending.length === 0 && (
        <p className="text-[15px] text-ink-mute">
          La lista está vacía. Desde una receta, pulsad «+ Faltan a la lista».
        </p>
      )}

      {groups.map(({ cat, lines }) => (
        <section key={cat} className="flex flex-col">
          <p className="kicker mb-1">{CATEGORY_LABEL[cat] ?? cat}</p>
          <ul className="border-t border-border">
            {lines.map((l) => (
              <Row
                key={l.key}
                line={l}
                recipes={l.items.flatMap((i) => (i.from_recipe_id && recipeTitle.get(i.from_recipe_id)) || [])}
                onToggle={() => toggle.mutate({ ids: l.items.map((i) => i.id), done: true })}
              />
            ))}
          </ul>
        </section>
      ))}

      {done.length > 0 && (
        <section className="flex flex-col">
          <div className="mb-1 flex items-baseline justify-between">
            <p className="kicker">Comprado</p>
            <button
              type="button"
              className="-my-2 min-h-11 pl-4 text-[12px] font-semibold uppercase tracking-[0.06em] text-signal"
              onClick={() => clearDone.mutate()}
              disabled={clearDone.isPending}
            >
              Borrar comprados
            </button>
          </div>
          <ul className="border-t border-border">
            {done.map((l) => (
              <Row key={l.key} line={l} done onToggle={() => toggle.mutate({ ids: l.items.map((i) => i.id), done: false })} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Row({
  line,
  recipes = [],
  done = false,
  onToggle,
}: {
  line: Line;
  recipes?: string[];
  done?: boolean;
  onToggle: () => void;
}) {
  const quantity = line.items.map((i) => i.quantity).filter(Boolean).join(" + ");
  return (
    <li className="border-b border-border">
      <button type="button" role="checkbox" aria-checked={done} onClick={onToggle} className="flex w-full items-center gap-3 py-3 text-left">
        <span
          aria-hidden
          className={`flex h-6 w-6 shrink-0 items-center justify-center border-[1.5px] text-[14px] ${
            done ? "border-success bg-success text-accent-ink" : "border-ink-faint"
          }`}
        >
          {done ? "✓" : ""}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className={`text-[15px] ${done ? "text-ink-faint line-through" : ""}`}>
            {line.text}
            {quantity ? <span className="text-ink-mute"> · {quantity}</span> : null}
          </span>
          {recipes.length > 0 && !done && (
            <span className="truncate text-[12px] text-ink-faint">Para: {recipes.join(", ")}</span>
          )}
        </span>
      </button>
    </li>
  );
}
