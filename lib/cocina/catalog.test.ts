// La búsqueda y la despensa contra el catálogo real.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildIndex, expandHave, normalize, resolve, searchIngredients, searchRecipeIngredientIds } from "./match.ts";
// @ts-ignore módulo .mjs sin tipos
import { loadIngredients, loadRecipes } from "../../supabase/seed/cocina/load.mjs";

const ings = loadIngredients();
const recipes = loadRecipes();
const idx = buildIndex(ings);

test("plurales acabados en -es: verdes, chiles, dulces", () => {
  for (const [a, b] of [["verdes", "verde"], ["chiles", "chile"], ["dulces", "dulce"], ["nueces", "nuez"], ["tomates", "tomate"], ["panes", "pan"]])
    assert.equal(normalize(a), normalize(b), a);
  assert.equal(resolve(idx, "Judías verdes"), "judia-verde");
  assert.equal(resolve(idx, "Pimientos verdes"), "pimiento-verde");
});

test("todo ingrediente se encuentra por su nombre y por su plural", () => {
  for (const i of ings) assert.equal(resolve(idx, i.name_es), i.id, i.name_es);
});

test("buscar pasta, queso, pollo: familias completas y sin intrusos", () => {
  const pasta = new Set(searchRecipeIngredientIds(ings, "pasta"));
  for (const id of ["espagueti", "macarron", "pasta-integral", "tallarin"]) assert.ok(pasta.has(id), id);
  for (const id of ["wasabi", "tahini", "pasta-curry", "pasta-gamba"]) assert.ok(!pasta.has(id), id);
  const queso = new Set(searchRecipeIngredientIds(ings, "quesos"));
  for (const id of ["queso-feta", "queso-parmesano", "mozzarella"]) assert.ok(queso.has(id), id);
  assert.ok(!queso.has("tofu"));
  const pollo = new Set(searchRecipeIngredientIds(ings, "pollo"));
  for (const id of ["pollo", "pechuga-pollo", "muslo-pollo"]) assert.ok(pollo.has(id), id);
  assert.ok(!pollo.has("caldo-pollo"));
  const conPollo = recipes.filter((r: any) => r.ingredients.some((i: any) => pollo.has(i.ingredient_id))).length;
  assert.ok(conPollo >= 70, String(conPollo));
});

test("autocompletar: lo evidente primero", () => {
  const top = (t: string, n = 4) => searchIngredients(ings, t, 8).slice(0, n).map((i) => i.id);
  assert.equal(top("pollo")[0], "pollo");
  assert.ok(top("pasta").every((id) => ["espagueti", "macarron", "tallarin", "pasta-lazos", "pasta-integral", "fideo", "lasana"].includes(id)), top("pasta").join());
  assert.equal(top("papas")[0], "patata");
  assert.equal(top("huev")[0], "huevo");
});

test("tener pollo vale para pechuga o muslo, y al revés; pechuga no vale para muslo", () => {
  assert.ok(expandHave(new Set(["pollo"])).has("pechuga-pollo"));
  assert.ok(expandHave(new Set(["pechuga-pollo"])).has("pollo"));
  assert.ok(!expandHave(new Set(["pechuga-pollo"])).has("muslo-pollo"));
  assert.ok(expandHave(new Set(["macarron"])).has("espagueti"));
  assert.ok(expandHave(new Set(["arroz"])).has("arroz-basmati"));
});

test("las equivalencias sólo usan ids del catálogo", () => {
  const ids = new Set(ings.map((i: any) => i.id));
  for (const i of ings) for (const id of expandHave(new Set([i.id]))) assert.ok(ids.has(id), id);
});
