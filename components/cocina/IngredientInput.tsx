"use client";

import { useMemo, useState } from "react";
import { searchIngredients, type Ingredient } from "@/lib/cocina/match";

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
  const { options, owned } = useMemo(() => {
    const found = searchIngredients(ingredients, text, 30);
    return {
      options: found.filter((i) => !exclude?.has(i.id)).slice(0, 8),
      owned: found.filter((i) => exclude?.has(i.id)).slice(0, 1),
    };
  }, [ingredients, text, exclude]);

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
            <li className="px-4 py-3 text-[14px] text-ink-mute">
              {!ingredients.length
                ? "Cargando ingredientes…"
                : owned.length
                  ? `${owned[0].name_es}: ya lo tenéis.`
                  : "No lo encuentro en el catálogo."}
            </li>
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
