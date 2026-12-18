import { test } from "node:test";
import assert from "node:assert/strict";
import { loadIngredients, loadRecipes } from "./load.mjs";
import { normalize } from "../../../lib/cocina/match.ts";

const ingredients = loadIngredients();
const recipes = loadRecipes();
const ingIds = new Set(ingredients.map((i) => i.id));
const CATEGORIES = new Set(["carne", "pescado", "marisco", "huevos", "lacteos", "verdura", "fruta", "legumbres", "cereales", "pasta-arroz", "panaderia", "frutos-secos", "especias", "salsas-condimentos", "conservas", "congelados", "dulces", "bebidas", "otros"]);

test("ingredientes: ids únicos y categoría válida", () => {
  assert.equal(ingIds.size, ingredients.length, "ids de ingrediente repetidos");
  for (const i of ingredients) {
    assert.match(i.id, /^[a-z0-9-]+$/, i.id);
    assert.ok(i.name_es, i.id);
    assert.ok(CATEGORIES.has(i.category), `${i.id}: categoría ${i.category}`);
  }
});

test("ningún nombre o sinónimo apunta a dos ingredientes", () => {
  const seen = new Map();
  const clashes = [];
  for (const i of ingredients)
    for (const n of [i.name_es, ...(i.aliases ?? [])]) {
      const k = normalize(n);
      if (seen.has(k) && seen.get(k) !== i.id) clashes.push(`${k}: ${seen.get(k)} / ${i.id}`);
      seen.set(k, i.id);
    }
  assert.deepEqual(clashes, []);
});

test("recetas: ids únicos", () => {
  const ids = recipes.map((r) => r.id);
  const dup = ids.filter((id, n) => ids.indexOf(id) !== n);
  assert.deepEqual(dup, []);
});

test("recetas: campos completos y válidos", () => {
  const errors = [];
  for (const r of recipes) {
    const e = (m) => errors.push(`${r._file} ${r.id}: ${m}`);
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
    for (const i of r.ingredients ?? []) if (!ingIds.has(i.ingredient_id)) e(`ingrediente desconocido ${i.ingredient_id}`);
  }
  assert.deepEqual(errors, []);
});
