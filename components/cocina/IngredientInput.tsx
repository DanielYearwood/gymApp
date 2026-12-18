"use client";

import { useMemo, useState } from "react";
import { normalize, type Ingredient } from "@/lib/cocina/match";

/** Busca ingredientes por nombre o sinónimo (sin importar tildes ni plurales). */
export function searchIngredients(ings: Ingredient[], text: string, limit = 8): Ingredient[] {
  const q = normalize(text);
  if (!q) return [];
  const scored: { ing: Ingredient; score: number }[] = [];
  for (const ing of ings) {
    let best = Infinity;
    for (const name of [ing.name_es, ...ing.aliases]) {
      const n = normalize(name);
      if (n === q) best = Math.min(best, 0);
      else if (n.startsWith(q)) best = Math.min(best, 1);
      else if (n.split(" ").some((w) => w.startsWith(q))) best = Math.min(best, 2);
      else if (n.includes(q)) best = Math.min(best, 3);
    }
    if (best < Infinity) scored.push({ ing, score: best });
  }
  return scored
    .sort((a, b) => a.score - b.score || a.ing.name_es.length - b.ing.name_es.length)
    .slice(0, limit)
    .map((s) => s.ing);
}

export function IngredientInput({
  ingredients,
  exclude,
  onPick,
  placeholder = "Añadir ingrediente…",
}: {
  ingredients: Ingredient[];
  exclude?: Set<string>;
  onPick: (ing: Ingredient) => void;
  placeholder?: string;
}) {
  const [text, setText] = useState("");
  const options = useMemo(
    () => searchIngredients(ingredients, text).filter((i) => !exclude?.has(i.id)),
    [ingredients, text, exclude],
  );

  const pick = (ing: Ingredient) => {
    onPick(ing);
    setText("");
  };

  return (
    <div className="relative">
      <input
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && options[0]) {
            e.preventDefault();
            pick(options[0]);
          }
        }}
        placeholder={placeholder}
        aria-label={placeholder}
        className="field"
        autoComplete="off"
      />
      {text && (
        <ul className="absolute inset-x-0 top-full z-20 mt-1 max-h-72 overflow-y-auto border border-ink bg-surface">
          {options.length === 0 && (
            <li className="px-4 py-3 text-[14px] text-ink-mute">No lo encuentro en el catálogo.</li>
          )}
          {options.map((o) => (
            <li key={o.id}>
              <button
                type="button"
                onClick={() => pick(o)}
                className="flex w-full items-baseline justify-between gap-3 px-4 py-3 text-left text-[15px] hover:bg-surface-3"
              >
                <span>{o.name_es}</span>
                {o.aliases[0] && <span className="truncate text-[12px] text-ink-faint">{o.aliases.slice(0, 2).join(", ")}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
