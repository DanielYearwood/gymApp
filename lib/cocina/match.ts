// Emparejado ingrediente ↔ receta. Sin dependencias: lo usan el cliente,
// los tests (node --test) y la validación del contenido.

export type Ingredient = {
  id: string;
  name_es: string;
  aliases: string[];
  is_staple: boolean;
  category: string;
};

export type RecipeIngredientRef = { ingredient_id: string; optional: boolean };

function singular(word: string): string {
  if (word.length < 4) return word;
  if (word.endsWith("ces")) return word.slice(0, -3) + "z"; // nueces → nuez
  if (/[lnrdj]es$/.test(word)) return word.slice(0, -2); // limones → limon
  if (word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

/** Minúsculas, sin tildes, espacios colapsados y singular básico por palabra. */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9ñ ]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map(singular)
    .join(" ");
}

/** Clave normalizada (nombre y sinónimos) → id de ingrediente. */
export function buildIndex(ings: Ingredient[]): Map<string, string> {
  const idx = new Map<string, string>();
  for (const ing of ings) {
    for (const name of [ing.name_es, ...ing.aliases]) {
      const key = normalize(name);
      if (key && !idx.has(key)) idx.set(key, ing.id);
    }
  }
  return idx;
}

export function resolve(index: Map<string, string>, text: string): string | null {
  return index.get(normalize(text)) ?? null;
}

export function scoreRecipe(
  items: RecipeIngredientRef[],
  have: Set<string>,
  staples: Set<string>,
): { coverage: number; missing: string[] } {
  const needed = items.filter((i) => !i.optional && !staples.has(i.ingredient_id));
  if (needed.length === 0) return { coverage: 1, missing: [] };
  const missing = needed.filter((i) => !have.has(i.ingredient_id)).map((i) => i.ingredient_id);
  return { coverage: (needed.length - missing.length) / needed.length, missing };
}

/** Recetas posibles: cobertura ≥ min, o tenéis algo y faltan como mucho 2 cosas. */
export function rankRecipes<T extends { id: string; ingredients: RecipeIngredientRef[] }>(
  recipes: T[],
  have: Set<string>,
  staples: Set<string>,
  min = 0.6,
): Array<T & { coverage: number; missing: string[] }> {
  return recipes
    .map((r) => ({ ...r, ...scoreRecipe(r.ingredients, have, staples) }))
    .filter((r) => r.coverage >= min || (r.coverage > 0 && r.missing.length <= 2))
    .sort((a, b) => b.coverage - a.coverage || a.missing.length - b.missing.length);
}
