import { test } from "node:test";
import assert from "node:assert/strict";
import { buildIndex, normalize, rankRecipes, resolve, scoreRecipe } from "./match.ts";

const ings = [
  { id: "patata", name_es: "Patata", aliases: ["papa"], is_staple: false, category: "verdura" },
  { id: "huevo", name_es: "Huevo", aliases: [], is_staple: false, category: "huevos" },
  { id: "sal", name_es: "Sal", aliases: [], is_staple: true, category: "despensa" },
  { id: "limon", name_es: "Limón", aliases: [], is_staple: false, category: "fruta" },
];
const staples = new Set(["sal"]);
const r = (id: string, optional = false) => ({ ingredient_id: id, optional });

test("normalize ignora tildes, mayúsculas, espacios y plurales", () => {
  assert.equal(normalize("  Patátas "), normalize("patata"));
  assert.equal(normalize("Limones"), normalize("limón"));
  assert.equal(normalize("garbanzos  cocidos"), normalize("garbanzo cocido"));
  assert.equal(normalize("Nueces"), normalize("nuez"));
});

test("resolve encuentra por nombre y por sinónimo", () => {
  const idx = buildIndex(ings);
  assert.equal(resolve(idx, "papa"), "patata");
  assert.equal(resolve(idx, "Patatas"), "patata");
  assert.equal(resolve(idx, "limones"), "limon");
  assert.equal(resolve(idx, "kriptonita"), null);
});

test("scoreRecipe cuenta cobertura sin staples", () => {
  assert.deepEqual(scoreRecipe([r("patata"), r("huevo"), r("sal")], new Set(["patata"]), staples), {
    coverage: 0.5,
    missing: ["huevo"],
  });
});

test("receta sólo con staples tiene cobertura 1", () => {
  assert.deepEqual(scoreRecipe([r("sal")], new Set(), staples), { coverage: 1, missing: [] });
});

test("un opcional que falta no cuenta", () => {
  assert.deepEqual(scoreRecipe([r("patata"), r("limon", true)], new Set(["patata"]), staples), {
    coverage: 1,
    missing: [],
  });
});

test("rankRecipes incluye las que les falta poco (1 o 2) si ya tenéis algo", () => {
  const recipes = [
    { id: "falta2", ingredients: [r("patata"), r("huevo"), r("limon")] }, // 1/3, faltan 2
    { id: "nada", ingredients: [r("huevo"), r("limon")] }, // 0/2
    { id: "falta3", ingredients: [r("patata"), r("huevo"), r("limon"), r("x")] }, // 1/4, faltan 3
  ];
  assert.deepEqual(rankRecipes(recipes, new Set(["patata"]), staples).map((x) => x.id), ["falta2"]);
});

test("rankRecipes descarta las lejanas y ordena", () => {
  const recipes = [
    { id: "a", ingredients: [r("patata"), r("huevo"), r("limon"), r("sal")] }, // 2/3
    { id: "b", ingredients: [r("patata"), r("huevo")] }, // 1
    { id: "c", ingredients: [r("limon"), r("x"), r("y"), r("huevo")] }, // 0.25, faltan 3
  ];
  const out = rankRecipes(recipes, new Set(["patata", "huevo"]), staples);
  assert.deepEqual(out.map((x) => x.id), ["b", "a"]);
  assert.deepEqual(out[1].missing, ["limon"]);
});

test("un ingrediente repetido en la receta cuenta una vez", () => {
  assert.deepEqual(scoreRecipe([r("patata"), r("huevo"), r("huevo")], new Set(["patata"]), staples), {
    coverage: 0.5,
    missing: ["huevo"],
  });
});
