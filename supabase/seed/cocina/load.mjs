// Carga el contenido de Cocina desde los JSON del repo.
// ingredients.json + ingredients-*.json (ampliaciones) y recipes/*.json (arrays de recetas).
import { readdirSync, readFileSync, existsSync } from "node:fs";

const dir = new URL("./", import.meta.url);
const readJson = (u) => JSON.parse(readFileSync(u, "utf8"));

export function loadIngredients() {
  const files = readdirSync(dir).filter((f) => /^ingredients(-.+)?\.json$/.test(f)).sort();
  return files.flatMap((f) => readJson(new URL(f, dir)));
}

export function loadRecipes() {
  const rdir = new URL("./recipes/", dir);
  if (!existsSync(rdir)) return [];
  return readdirSync(rdir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .flatMap((f) => readJson(new URL(f, rdir)).map((r) => ({ ...r, _file: f })));
}
