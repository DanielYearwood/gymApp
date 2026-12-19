// Genera supabase/seed/cocina/sql/cocina-data-N.sql (idempotente) desde los JSON.
// Se pegan en el editor SQL de Supabase en orden. Ejecutar: npm run cocina:sql
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { loadIngredients, loadRecipes } from "./load.mjs";

const MAX = 900_000; // bytes por fichero (límite cómodo del editor SQL)
const q = (v) => (v === null || v === undefined ? "null" : `'${String(v).replace(/'/g, "''")}'`);
const arr = (a) => (a && a.length ? `array[${a.map(q).join(",")}]::text[]` : "'{}'::text[]");
const num = (n) => (Number.isFinite(n) ? String(n) : "null");

const ingredients = loadIngredients();
const recipes = loadRecipes();
const chunks = [];

for (let i = 0; i < ingredients.length; i += 200) {
  const rows = ingredients.slice(i, i + 200).map(
    (g) => `(${q(g.id)},${q(g.name_es)},${arr(g.aliases)},${g.is_staple ? "true" : "false"},${q(g.category)})`,
  );
  chunks.push(
    `insert into public.ingredients (id,name_es,aliases,is_staple,category) values\n${rows.join(",\n")}\n` +
      `on conflict (id) do update set name_es=excluded.name_es, aliases=excluded.aliases, is_staple=excluded.is_staple, category=excluded.category;\n`,
  );
}

for (const r of recipes) {
  let s =
    `insert into public.recipes (id,title_es,summary,minutes,difficulty,meal,tags,servings,protein_g,image_url,image_credit,source_name,source_url,steps) values\n` +
    `(${q(r.id)},${q(r.title_es)},${q(r.summary ?? "")},${num(r.minutes)},${q(r.difficulty)},${q(r.meal)},${arr(r.tags)},${num(r.servings ?? 2)},${num(r.protein_g)},${q(r.image_url)},${q(r.image_credit)},${q(r.source_name)},${q(r.source_url)},${arr(r.steps)})\n` +
    `on conflict (id) do update set title_es=excluded.title_es, summary=excluded.summary, minutes=excluded.minutes, difficulty=excluded.difficulty, meal=excluded.meal, tags=excluded.tags, servings=excluded.servings, protein_g=excluded.protein_g, image_url=excluded.image_url, image_credit=excluded.image_credit, source_name=excluded.source_name, source_url=excluded.source_url, steps=excluded.steps;\n` +
    `delete from public.recipe_ingredients where recipe_id=${q(r.id)};\n`;
  const rows = r.ingredients.map(
    (i, n) => `(${q(r.id)},${n},${q(i.ingredient_id)},${q(i.quantity ?? "")},${q(i.note ?? null)},${i.optional ? "true" : "false"})`,
  );
  s += `insert into public.recipe_ingredients (recipe_id,position,ingredient_id,quantity,note,optional) values\n${rows.join(",\n")};\n`;
  chunks.push(s);
}

const outDir = new URL("./sql/", import.meta.url);
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
const files = [];
let cur = "";
for (const c of chunks) {
  if (cur && Buffer.byteLength(cur + c) > MAX) {
    files.push(cur);
    cur = "";
  }
  cur += c;
}
if (cur) files.push(cur);
files.forEach((body, n) => writeFileSync(new URL(`cocina-data-${n + 1}.sql`, outDir), `begin;\n${body}commit;\n`));
console.log(`${ingredients.length} ingredientes, ${recipes.length} recetas → ${files.length} fichero(s) en supabase/seed/cocina/sql/`);
