// Descarga todas las recetas de TheMealDB (clave de prueba "1", uso personal)
// a supabase/seed/cocina/raw/mealdb.json. Se ejecuta una vez: node supabase/seed/cocina/fetch-mealdb.mjs
import { mkdirSync, writeFileSync } from "node:fs";

const out = new URL("./raw/", import.meta.url);
mkdirSync(out, { recursive: true });
const meals = new Map();
for (const letter of "abcdefghijklmnopqrstuvwxyz") {
  const res = await fetch(`https://www.themealdb.com/api/json/v1/1/search.php?f=${letter}`);
  const json = await res.json();
  for (const m of json.meals ?? []) meals.set(m.idMeal, m);
}
const list = [...meals.values()].map((m) => {
  const ingredients = [];
  for (let i = 1; i <= 20; i++) {
    const name = (m[`strIngredient${i}`] ?? "").trim();
    if (name) ingredients.push({ name, measure: (m[`strMeasure${i}`] ?? "").trim() });
  }
  return {
    id: m.idMeal,
    name: m.strMeal,
    category: m.strCategory,
    area: m.strArea,
    image: m.strMealThumb,
    instructions: m.strInstructions,
    ingredients,
  };
});
writeFileSync(new URL("mealdb.json", out), JSON.stringify(list, null, 1));
console.log(`${list.length} recetas`);
