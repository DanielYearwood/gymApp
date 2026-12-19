"use client";

import { useEffect, useMemo, useState } from "react";
import { PageIntro } from "@/components/PageIntro";
import { Chip, CocinaTabs, RecipeCard } from "@/components/cocina/ui";
import { searchIngredients } from "@/components/cocina/IngredientInput";
import { normalize } from "@/lib/cocina/match";
import { useFavorites, useIngredients, useRecipePhotos, useRecipes, type Recipe } from "@/lib/queries/cocina";

const MEALS = [
  { value: "", label: "Todo" },
  { value: "desayuno", label: "Desayuno" },
  { value: "comida", label: "Comida o cena" },
  { value: "snack", label: "Snack" },
  { value: "postre", label: "Postre" },
];

const COLLECTIONS: { title: string; test: (r: Recipe) => boolean }[] = [
  { title: "Altas en proteína", test: (r) => r.tags.includes("alto-proteina") && r.tags.includes("sano") && r.meal === "comida" },
  { title: "Para dejar hechas", test: (r) => r.tags.includes("para-dejar-hecho") },
  { title: "Rápidas, menos de 20 min", test: (r) => r.minutes < 20 && r.meal !== "postre" },
  { title: "Desayunos", test: (r) => r.meal === "desayuno" },
  { title: "Postres sanos", test: (r) => r.meal === "postre" && r.tags.includes("sano") },
];

const PAGE = 24;

/** Orden que cambia cada día (igual para los dos): así las colecciones dan ideas nuevas. */
function dailyRank(id: string, day: string) {
  let h = 2166136261;
  for (const c of day + id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h ^= h >>> 15;
  return Math.imul(h, 2246822507) >>> 0;
}

export default function CocinaPage() {
  const recipes = useRecipes();
  const ingredients = useIngredients();
  const favorites = useFavorites();
  const photos = useRecipePhotos();

  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [meal, setMeal] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [onlyHealthy, setOnlyHealthy] = useState(false);
  const [onlyFavs, setOnlyFavs] = useState(false);
  const [shown, setShown] = useState(PAGE);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(q), 250);
    return () => clearTimeout(id);
  }, [q]);
  useEffect(() => setShown(PAGE), [debounced, meal, difficulty, onlyHealthy, onlyFavs]);

  const filtering = !!(debounced.trim() || meal || difficulty || onlyHealthy || onlyFavs);

  const results = useMemo(() => {
    const list = recipes.data ?? [];
    const favs = new Set(favorites.data ?? []);
    const nq = normalize(debounced);
    // Si el texto es un ingrediente (o su sinónimo), también busca recetas que lo lleven.
    const ingIds = new Set(nq ? searchIngredients(ingredients.data ?? [], debounced, 5).map((i) => i.id) : []);
    return list.filter((r) => {
      if (meal && r.meal !== meal) return false;
      if (difficulty && r.difficulty !== difficulty) return false;
      if (onlyHealthy && !r.tags.includes("sano")) return false;
      if (onlyFavs && !favs.has(r.id)) return false;
      if (!nq) return true;
      return normalize(r.title_es).includes(nq) || r.ingredients.some((i) => ingIds.has(i.ingredient_id));
    });
  }, [recipes.data, ingredients.data, favorites.data, debounced, meal, difficulty, onlyHealthy, onlyFavs]);

  const collections = useMemo(() => {
    const day = new Date().toLocaleDateString("sv-SE");
    const shuffled = [...(recipes.data ?? [])].sort((a, b) => dailyRank(a.id, day) - dailyRank(b.id, day));
    return COLLECTIONS.map((c) => ({ title: c.title, items: shuffled.filter(c.test).slice(0, 12) }));
  }, [recipes.data]);

  return (
    <div className="flex flex-col gap-6">
      <PageIntro
        title="Cocina"
        count={recipes.data ? recipes.data.length : "—"}
        countLabel="recetas"
      />
      <CocinaTabs />

      <div className="flex flex-col gap-3">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar receta o ingrediente…"
          aria-label="Buscar receta o ingrediente"
          className="field"
        />
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          {MEALS.map((m) => (
            <Chip key={m.value} selected={meal === m.value} onClick={() => setMeal(m.value)}>
              {m.label}
            </Chip>
          ))}
        </div>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          <Chip selected={difficulty === "sencilla"} onClick={() => setDifficulty(difficulty === "sencilla" ? "" : "sencilla")}>
            Sencilla
          </Chip>
          <Chip selected={difficulty === "elaborada"} onClick={() => setDifficulty(difficulty === "elaborada" ? "" : "elaborada")}>
            Elaborada
          </Chip>
          <Chip selected={onlyHealthy} onClick={() => setOnlyHealthy(!onlyHealthy)}>
            Sano
          </Chip>
          <Chip selected={onlyFavs} onClick={() => setOnlyFavs(!onlyFavs)}>
            Favoritas
          </Chip>
        </div>
      </div>

      {recipes.isLoading && <p className="text-[15px] text-ink-mute">Cargando recetas…</p>}
      {recipes.error && <p className="text-[15px] text-danger">No se han podido cargar las recetas.</p>}

      {recipes.data && !filtering &&
        collections.map((c) => {
          const { items } = c;
          if (!items.length) return null;
          return (
            <section key={c.title} className="flex flex-col gap-3">
              <h2 className="section-title">{c.title}</h2>
              <div className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-1">
                {items.map((r) => (
                  <RecipeCard key={r.id} recipe={r} photo={photos.data?.[r.id]} compact />
                ))}
              </div>
            </section>
          );
        })}

      {recipes.data && (
        <section className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <h2 className="section-title">{filtering ? "Resultados" : "Todas"}</h2>
            <p className="text-[13px] text-ink-mute">{results.length}</p>
          </div>
          {results.length === 0 ? (
            <p className="text-[15px] text-ink-mute">No hay recetas con esos filtros.</p>
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3">
              {results.slice(0, shown).map((r) => (
                <RecipeCard key={r.id} recipe={r} photo={photos.data?.[r.id]} />
              ))}
            </div>
          )}
          {results.length > shown && (
            <button type="button" className="button-secondary self-center" onClick={() => setShown(shown + PAGE)}>
              Ver más
            </button>
          )}
        </section>
      )}
    </div>
  );
}
