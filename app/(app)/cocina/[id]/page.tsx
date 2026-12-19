"use client";

import { useParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { BackLink } from "@/components/BackLink";
import { ErrorNote, RecipeImage, recipeMeta } from "@/components/cocina/ui";
import { expandHave } from "@/lib/cocina/match";
import { MEAL_LABEL, TAG_LABEL } from "@/lib/cocina/labels";
import {
  useAddShopping,
  useFavorites,
  useIngredients,
  usePantry,
  useRecipe,
  useRecipePhotos,
  useToggleFavorite,
  useUploadRecipePhoto,
} from "@/lib/queries/cocina";

export default function RecipePage() {
  const { id } = useParams<{ id: string }>();
  const { data: recipe, isLoading, error } = useRecipe(id);
  const ingredients = useIngredients();
  const pantry = usePantry();
  const favorites = useFavorites();
  const photos = useRecipePhotos();
  const toggleFav = useToggleFavorite();
  const addShopping = useAddShopping();
  const upload = useUploadRecipePhoto();
  const fileRef = useRef<HTMLInputElement>(null);
  const [added, setAdded] = useState<number | null>(null);

  const byId = useMemo(() => new Map((ingredients.data ?? []).map((i) => [i.id, i])), [ingredients.data]);
  const have = useMemo(() => expandHave(new Set(pantry.data ?? [])), [pantry.data]);

  if (isLoading) return <p className="text-[15px] text-ink-mute">Cargando…</p>;
  if (!recipe)
    return (
      <div className="flex flex-col gap-4">
        <BackLink href="/cocina" label="Cocina" />
        {error ? (
          <ErrorNote error={error}>No se ha podido cargar la receta. Comprueba la conexión.</ErrorNote>
        ) : (
          <p className="text-[15px] text-ink-mute">Esta receta no existe.</p>
        )}
      </div>
    );

  const ready = !!ingredients.data && !!pantry.data;
  const isFav = (favorites.data ?? []).includes(recipe.id);
  const missing = recipe.ingredients.filter(
    (i) => !i.optional && !have.has(i.ingredient_id) && !byId.get(i.ingredient_id)?.is_staple,
  );
  const ownPhoto = photos.data?.[recipe.id];

  return (
    <article className="flex flex-col gap-6">
      <BackLink href="/cocina" label="Cocina" />

      <div className="flex flex-col gap-2">
        <RecipeImage src={ownPhoto ?? recipe.image_url} alt={recipe.title_es} className="aspect-[4/3] w-full rounded-sm" />
        <p className="text-[12px] text-ink-faint">
          Foto: {ownPhoto ? "vuestra" : recipe.image_credit}
        </p>
      </div>

      <header className="flex flex-col gap-2">
        <p className="kicker">
          {MEAL_LABEL[recipe.meal]} · {recipeMeta(recipe)} · {recipe.servings} raciones
        </p>
        <h1 className="page-title">{recipe.title_es}</h1>
        {recipe.summary && <p className="text-[15px] leading-6 text-ink-mute">{recipe.summary}</p>}
        <div className="flex flex-wrap gap-2 pt-1">
          {recipe.tags.filter((t) => TAG_LABEL[t]).map((t) => (
            <span key={t} className="border border-border-strong px-2 py-0.5 text-[12px] font-medium text-ink-mute">
              {TAG_LABEL[t]}
            </span>
          ))}
          {recipe.protein_g ? (
            <span className="border border-border-strong px-2 py-0.5 text-[12px] font-medium text-ink-mute">
              ~{recipe.protein_g} g proteína/ración
            </span>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2 pt-2">
          <button
            type="button"
            className="button-secondary"
            onClick={() => toggleFav.mutate({ recipeId: recipe.id, on: !isFav })}
            disabled={toggleFav.isPending}
          >
            {isFav ? "★ Favorita" : "☆ Guardar"}
          </button>
          <button type="button" className="button-secondary" onClick={() => fileRef.current?.click()} disabled={upload.isPending}>
            {upload.isPending ? "Subiendo…" : ownPhoto ? "Cambiar foto" : "Subir vuestra foto"}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) upload.mutate({ recipeId: recipe.id, file });
              e.target.value = "";
            }}
          />
        </div>
        <ErrorNote error={toggleFav.error}>No se ha podido guardar. Inténtalo otra vez.</ErrorNote>
        <ErrorNote error={upload.error}>No se ha podido subir la foto.</ErrorNote>
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="section-title">Ingredientes</h2>
        <ul className="flex flex-col border-t border-border">
          {recipe.ingredients.map((i) => {
            const ing = byId.get(i.ingredient_id);
            const inHouse = have.has(i.ingredient_id) || ing?.is_staple;
            return (
              <li key={i.position} className="flex items-baseline justify-between gap-3 border-b border-border py-2.5">
                <span className="text-[15px]">
                  {ing?.name_es ?? i.ingredient_id}
                  {i.note ? <span className="text-ink-mute"> — {i.note}</span> : null}
                </span>
                <span className="flex shrink-0 items-baseline gap-3">
                  <span className="text-[14px] text-ink-mute">{i.quantity}</span>
                  <span className={`text-[11px] font-semibold uppercase tracking-[0.08em] ${inHouse ? "text-success" : "text-ink-faint"}`}>
                    {!ready ? "" : inHouse ? "En casa" : i.optional ? "Opcional" : "Falta"}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
        <ErrorNote error={ingredients.error ?? pantry.error}>
          No se ha podido comprobar qué tenéis en casa.
        </ErrorNote>
        {!ready ? null : missing.length > 0 ? (
          <button
            type="button"
            className="button-primary self-start"
            disabled={addShopping.isPending}
            onClick={() =>
              addShopping.mutate(
                missing.map((i) => ({
                  ingredient_id: i.ingredient_id,
                  text: byId.get(i.ingredient_id)?.name_es ?? i.ingredient_id,
                  quantity: [i.quantity, i.note && `(${i.note})`].filter(Boolean).join(" "),
                  from_recipe_id: recipe.id,
                })),
                { onSuccess: (n) => setAdded(n ?? 0) },
              )
            }
          >
            + Faltan a la lista ({missing.length})
          </button>
        ) : (
          <p className="text-[14px] font-medium text-success">Tenéis todo lo necesario.</p>
        )}
        <ErrorNote error={addShopping.error}>No se ha podido añadir a la lista. Inténtalo otra vez.</ErrorNote>
        {added !== null && !addShopping.error && (
          <p className="text-[13px] text-ink-mute">
            {added === 0 ? "Ya estaba todo en la lista." : `Añadido${added === 1 ? "" : "s"} ${added} a la lista.`}
          </p>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="section-title">Pasos</h2>
        <ol className="flex flex-col gap-4">
          {recipe.steps.map((s, n) => (
            <li key={n} className="grid grid-cols-[28px_1fr] gap-2">
              <span className="font-display text-[20px] leading-6 text-signal">{n + 1}</span>
              <p className="text-[15px] leading-6">{s}</p>
            </li>
          ))}
        </ol>
      </section>

      <a
        href={recipe.source_url}
        target="_blank"
        rel="noopener noreferrer"
        className="self-start border-b border-ink pb-0.5 text-[14px] font-semibold"
      >
        Ver receta original · {recipe.source_name} ↗
      </a>
    </article>
  );
}
