"use client";

import { useMemo, useState } from "react";
import { PageIntro } from "@/components/PageIntro";
import { CocinaTabs } from "@/components/cocina/ui";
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

  const items = shopping.data ?? [];
  const pending = items.filter((i) => !i.done);
  const done = items.filter((i) => i.done);

  const groups = useMemo(() => {
    const g = new Map<string, ShoppingItem[]>();
    for (const it of pending) {
      const cat = (it.ingredient_id && byId.get(it.ingredient_id)?.category) || "otros";
      g.set(cat, [...(g.get(cat) ?? []), it]);
    }
    return CATEGORY_ORDER.filter((c) => g.has(c)).map((c) => ({ cat: c, items: g.get(c)! }));
  }, [pending, byId]);

  const submit = () => {
    const t = text.trim();
    if (!t) return;
    const id = resolve(index, t);
    add.mutate([{ ingredient_id: id ?? undefined, text: id ? byId.get(id)!.name_es : t }]);
    setText("");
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

      {shopping.data && pending.length === 0 && (
        <p className="text-[15px] text-ink-mute">
          La lista está vacía. Desde una receta, pulsad «+ Faltan a la lista».
        </p>
      )}

      {groups.map(({ cat, items }) => (
        <section key={cat} className="flex flex-col">
          <p className="kicker mb-1">{CATEGORY_LABEL[cat] ?? cat}</p>
          <ul className="border-t border-border">
            {items.map((it) => (
              <Row key={it.id} item={it} recipe={it.from_recipe_id ? recipeTitle.get(it.from_recipe_id) : undefined} onToggle={() => toggle.mutate({ id: it.id, done: true })} />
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
              className="text-[12px] font-semibold uppercase tracking-[0.06em] text-signal"
              onClick={() => clearDone.mutate()}
              disabled={clearDone.isPending}
            >
              Borrar comprados
            </button>
          </div>
          <ul className="border-t border-border">
            {done.map((it) => (
              <Row key={it.id} item={it} onToggle={() => toggle.mutate({ id: it.id, done: false })} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Row({ item, recipe, onToggle }: { item: ShoppingItem; recipe?: string; onToggle: () => void }) {
  return (
    <li className="border-b border-border">
      <button type="button" onClick={onToggle} className="flex w-full items-center gap-3 py-3 text-left">
        <span
          aria-hidden
          className={`flex h-6 w-6 shrink-0 items-center justify-center border-[1.5px] text-[14px] ${
            item.done ? "border-success bg-success text-accent-ink" : "border-ink-faint"
          }`}
        >
          {item.done ? "✓" : ""}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className={`text-[15px] ${item.done ? "text-ink-faint line-through" : ""}`}>
            {item.text}
            {item.quantity ? <span className="text-ink-mute"> · {item.quantity}</span> : null}
          </span>
          {recipe && !item.done && <span className="truncate text-[12px] text-ink-faint">Para: {recipe}</span>}
        </span>
      </button>
    </li>
  );
}
