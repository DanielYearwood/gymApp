// Valida un fichero de recetas (y su ampliación de ingredientes, si se pasa) contra el catálogo.
// Uso: node supabase/seed/cocina/check-file.mjs recipes/mealdb-1.json [ingredients-mealdb-1.json]
import { readFileSync, existsSync } from "node:fs";
import { normalize } from "../../../lib/cocina/match.ts";

const dir = new URL("./", import.meta.url);
const [recipesFile, extraFile] = process.argv.slice(2);
const read = (f) => JSON.parse(readFileSync(new URL(f, dir), "utf8"));

const base = read("ingredients.json");
const extra = extraFile && existsSync(new URL(extraFile, dir)) ? read(extraFile) : [];
const ingredients = [...base, ...extra];
const ids = new Set(ingredients.map((i) => i.id));
const errors = [];

if (ids.size !== ingredients.length) errors.push("ids de ingrediente repetidos (¿la ampliación repite uno del catálogo?)");
const seen = new Map();
for (const i of ingredients)
  for (const n of [i.name_es, ...(i.aliases ?? [])]) {
    const k = normalize(n);
    if (seen.has(k) && seen.get(k) !== i.id) errors.push(`sinónimo "${k}" en ${seen.get(k)} y ${i.id}`);
    seen.set(k, i.id);
  }

const recipes = read(recipesFile);
const rids = new Set();
for (const r of recipes) {
  const e = (m) => errors.push(`${r.id}: ${m}`);
  if (rids.has(r.id)) e("id repetido");
  rids.add(r.id);
  if (!/^[a-z0-9-]+$/.test(r.id ?? "")) e("id");
  if (!r.title_es) e("title_es");
  if (!Number.isInteger(r.minutes) || r.minutes <= 0) e("minutes");
  if (!["sencilla", "elaborada"].includes(r.difficulty)) e("difficulty");
  if (!["desayuno", "comida", "snack", "postre"].includes(r.meal)) e("meal");
  if (!Array.isArray(r.tags)) e("tags");
  if (!/^https:\/\//.test(r.image_url ?? "")) e("image_url");
  if (!r.image_credit) e("image_credit");
  if (!r.source_name) e("source_name");
  if (!/^https:\/\//.test(r.source_url ?? "")) e("source_url");
  if (!Array.isArray(r.steps) || r.steps.length < 2) e("steps");
  if (!Array.isArray(r.ingredients) || r.ingredients.length < 2) e("ingredients");
  for (const i of r.ingredients ?? []) if (!ids.has(i.ingredient_id)) e(`ingrediente desconocido ${i.ingredient_id}`);
}
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`OK: ${recipes.length} recetas`);
