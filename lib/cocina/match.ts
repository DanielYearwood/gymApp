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

/** Raíz común de singular y plural: verde(s) → verd, limón/limones → limon, nuez/nueces → nuez. */
function singular(word: string): string {
  if (word.length < 4) return word;
  let w = word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word;
  if (w.length > 3 && /[^aeiou]e$/.test(w)) w = w.slice(0, -1);
  return w.replace(/c$/, "z");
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

// ── Familias ────────────────────────────────────────────────────────────────
const PASTA = ["espagueti", "macarron", "tallarin", "pasta-lazos", "pasta-integral", "fideo", "lasana"];
const QUESO_EXTRA = new Set(["mozzarella", "requeson", "ricotta", "mascarpone", "paneer"]);

/** Palabras genéricas que la gente busca → qué ingredientes abarcan. */
const FAMILIES: Record<string, (i: Ingredient) => boolean> = {
  pollo: (i) => i.category === "carne" && i.id.includes("pollo"),
  pavo: (i) => i.category === "carne" && i.id.includes("pavo"),
  ternera: (i) => i.category === "carne" && i.id.includes("ternera"),
  cerdo: (i) => i.category === "carne" && i.id.includes("cerdo") && !i.id.startsWith("manteca"),
  cordero: (i) => i.category === "carne" && i.id.includes("cordero"),
  carne: (i) => i.category === "carne",
  pescado: (i) => i.category === "pescado",
  marisco: (i) => i.category === "marisco",
  legumbre: (i) => i.category === "legumbres",
  queso: (i) => i.category === "lacteos" && (i.id.startsWith("queso") || QUESO_EXTRA.has(i.id)),
  pasta: (i) => PASTA.includes(i.id),
  arroz: (i) => i.category === "pasta-arroz" && /^arroz/.test(i.id),
};

function familyOf(q: string) {
  const key = Object.keys(FAMILIES).find((k) => normalize(k) === q);
  return key ? FAMILIES[key] : null;
}

/** Autocompletado: nombre exacto, sinónimo exacto, familia, nombre y por último sinónimos parciales. */
export function searchIngredients(ings: Ingredient[], text: string, limit = 8): Ingredient[] {
  const q = normalize(text);
  if (!q) return [];
  const family = familyOf(q);
  const score = (ing: Ingredient) => {
    const name = normalize(ing.name_es);
    const aliases = ing.aliases.map(normalize);
    if (name === q) return 0;
    if (aliases.includes(q)) return 1;
    if (family?.(ing)) return 2;
    if (name.startsWith(q)) return 3;
    if (name.split(" ").some((w) => w.startsWith(q))) return 4;
    if (aliases.some((a) => a.startsWith(q))) return 5;
    if (aliases.some((a) => a.split(" ").some((w) => w.startsWith(q)))) return 6;
    return Infinity;
  };
  return ings
    .map((ing) => ({ ing, s: score(ing) }))
    .filter((x) => x.s < Infinity)
    .sort((a, b) => a.s - b.s || a.ing.name_es.length - b.ing.name_es.length)
    .slice(0, limit)
    .map((x) => x.ing);
}

/** Ingredientes que cuentan al buscar recetas por texto. */
export function searchRecipeIngredientIds(ings: Ingredient[], text: string): string[] {
  const q = normalize(text);
  if (q.length < 3) return [];
  const family = familyOf(q);
  if (family) return ings.filter(family).map((i) => i.id);
  const exact = ings.filter((i) => [i.name_es, ...i.aliases].some((n) => normalize(n) === q));
  const byName = ings.filter((i) => normalize(i.name_es).startsWith(q));
  return [...new Set([...exact, ...byName].map((i) => i.id))];
}

/** El genérico vale por cualquiera de sus cortes y cada corte por el genérico. */
const GENERIC: Record<string, string[]> = {
  pollo: ["pechuga-pollo", "muslo-pollo"],
  ternera: ["ternera-guisar", "filete-ternera", "solomillo-ternera"],
  cerdo: ["lomo-cerdo", "chuleta-cerdo", "paleta-cerdo"],
  cordero: ["pierna-cordero", "chuleta-cordero"],
  "pescado-blanco": ["merluza", "bacalao", "lubina", "dorada", "rape"],
};

/** Intercambiables en la práctica. */
const SWAPS: string[][] = [
  PASTA.filter((id) => id !== "lasana" && id !== "fideo"),
  ["arroz", "arroz-basmati", "arroz-jazmin", "arroz-integral"],
  ["leche", "leche-desnatada"],
  ["yogur-natural", "yogur-griego"],
  ["cebolla", "cebolla-morada"],
  ["pimiento-rojo", "pimiento-verde", "pimiento-amarillo", "pimiento-italiano"],
  ["pan", "pan-molde", "pan-integral"],
  ["gamba", "langostino"],
  ["azucar", "azucar-moreno"],
  ["tomate", "tomate-cherry"],
  ["queso-semicurado", "queso-cheddar", "queso-emmental", "queso-gruyere", "queso-rallado", "queso-manchego"],
];

/** Lo que tenéis más lo que eso puede sustituir. */
export function expandHave(have: Set<string>): Set<string> {
  const out = new Set(have);
  for (const id of have) {
    GENERIC[id]?.forEach((x) => out.add(x));
    for (const [g, cuts] of Object.entries(GENERIC)) if (cuts.includes(id)) out.add(g);
    for (const s of SWAPS) if (s.includes(id)) s.forEach((x) => out.add(x));
  }
  return out;
}

export function scoreRecipe(
  items: RecipeIngredientRef[],
  have: Set<string>,
  staples: Set<string>,
): { coverage: number; missing: string[] } {
  const needed = [
    ...new Map(
      items.filter((i) => !i.optional && !staples.has(i.ingredient_id)).map((i) => [i.ingredient_id, i]),
    ).values(),
  ];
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
