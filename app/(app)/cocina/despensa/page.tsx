"use client";

import { useMemo, useState } from "react";
import { PageIntro } from "@/components/PageIntro";
import { CocinaTabs, ErrorNote, RecipeCard } from "@/components/cocina/ui";
import { IngredientInput } from "@/components/cocina/IngredientInput";
import { CATEGORY_LABEL, CATEGORY_ORDER } from "@/lib/cocina/labels";
import { expandHave, rankRecipes } from "@/lib/cocina/match";
import {
  useAddPantry,
  useAddShopping,
  useHousehold,
  useIngredients,
  usePantry,
  useRecipePhotos,
  useRecipes,
  useRemovePantry,
} from "@/lib/queries/cocina";

const SHOW = 30;

export default function DespensaPage() {
  const household = useHousehold();
  const ingredients = useIngredients();
  const pantry = usePantry();
  const recipes = useRecipes();
  const photos = useRecipePhotos();
  const addPantry = useAddPantry();
  const removePantry = useRemovePantry();
  const addShopping = useAddShopping();
  const [addedFor, setAddedFor] = useState<string | null>(null);

  const byId = useMemo(() => new Map((ingredients.data ?? []).map((i) => [i.id, i])), [ingredients.data]);
  const have = useMemo(() => new Set(pantry.data ?? []), [pantry.data]);
  const staples = useMemo(
    () => new Set((ingredients.data ?? []).filter((i) => i.is_staple).map((i) => i.id)),
    [ingredients.data],
  );

  const grouped = useMemo(() => {
    const g = new Map<string, string[]>();
    for (const id of pantry.data ?? []) {
      const cat = byId.get(id)?.category ?? "otros";
      g.set(cat, [...(g.get(cat) ?? []), id]);
    }
    return CATEGORY_ORDER.filter((c) => g.has(c)).map((c) => ({
      cat: c,
      ids: g.get(c)!.sort((a, b) => (byId.get(a)?.name_es ?? a).localeCompare(byId.get(b)?.name_es ?? b)),
    }));
  }, [pantry.data, byId]);

  const ranked = useMemo(
    () => (have.size ? rankRecipes(recipes.data ?? [], expandHave(have), staples) : []),
    [recipes.data, have, staples],
  );

  if (household.data === null)
    return (
      <div className="flex flex-col gap-6">
        <PageIntro title="Cocina" />
        <CocinaTabs />
        <p className="text-[15px] text-ink-mute">Tu usuario no está en ningún hogar todavía.</p>
      </div>
    );

  return (
    <div className="flex flex-col gap-6">
      <PageIntro
        title="Despensa"
        description="Lo que hay en casa. Compartida entre los dos."
        count={pantry.data ? pantry.data.length : "—"}
        countLabel="ingredientes"
      />
      <CocinaTabs />

      <IngredientInput
        ingredients={ingredients.data ?? []}
        exclude={have}
        onPick={(ing) => addPantry.mutate([ing.id])}
        placeholder="¿Qué tenéis? Ej.: pollo, papa, yogur…"
      />

      <ErrorNote error={addPantry.error ?? removePantry.error ?? addShopping.error}>
        No se ha podido guardar. Inténtalo otra vez.
      </ErrorNote>
      <ErrorNote error={pantry.error ?? ingredients.error ?? recipes.error}>
        No se ha podido cargar la despensa. Comprueba la conexión.
      </ErrorNote>

      {grouped.length > 0 ? (
        <div className="flex flex-col gap-4">
          {grouped.map(({ cat, ids }) => (
            <div key={cat} className="flex flex-col gap-2">
              <p className="kicker">{CATEGORY_LABEL[cat] ?? cat}</p>
              <div className="flex flex-wrap gap-2">
                {ids.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => removePantry.mutate(id)}
                    aria-label={`Quitar ${byId.get(id)?.name_es ?? id}`}
                    className="inline-flex min-h-9 items-center gap-2 border border-border-strong bg-surface px-3 text-[14px] hover:border-ink"
                  >
                    {byId.get(id)?.name_es ?? id}
                    <span aria-hidden className="text-ink-faint">×</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        pantry.data && (
          <p className="text-[15px] text-ink-mute">
            Añadid lo que tengáis en la nevera y la despensa. La sal, el aceite y las especias básicas ya se dan por hechas.
          </p>
        )
      )}

      {have.size > 0 && (
        <section className="flex flex-col gap-4">
          <div className="flex items-baseline justify-between">
            <h2 className="section-title">Qué podéis hacer</h2>
            <p className="text-[13px] text-ink-mute">{ranked.length}</p>
          </div>
          {ranked.length === 0 && (
            <p className="text-[15px] text-ink-mute">
              Con esto aún no sale ninguna receta. Añadid algún ingrediente más.
            </p>
          )}
          <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3">
            {ranked.slice(0, SHOW).map((r) => {
              const total = new Set(
                r.ingredients.filter((i) => !i.optional && !staples.has(i.ingredient_id)).map((i) => i.ingredient_id),
              ).size;
              const got = total - r.missing.length;
              return (
                <RecipeCard
                  key={r.id}
                  recipe={r}
                  photo={photos.data?.[r.id]}
                  footer={
                    <div className="mt-1.5 flex flex-col gap-1.5">
                      <p className={`text-[13px] font-semibold ${r.missing.length ? "text-ink" : "text-success"}`}>
                        Tenéis {got} de {total}
                      </p>
                      {r.missing.length > 0 && (
                        <>
                          <p className="text-[13px] leading-5 text-ink-mute">
                            Falta: {r.missing.map((id) => byId.get(id)?.name_es ?? id).join(", ")}
                          </p>
                          <button
                            type="button"
                            className="-my-1 inline-flex min-h-11 items-center self-start text-[12px] font-semibold uppercase tracking-[0.06em] underline underline-offset-4"
                            disabled={addShopping.isPending}
                            onClick={() =>
                              addShopping.mutate(
                                r.missing.map((id) => {
                                  const i = r.ingredients.find((x) => x.ingredient_id === id);
                                  return {
                                    ingredient_id: id,
                                    text: byId.get(id)?.name_es ?? id,
                                    quantity: [i?.quantity, i?.note && `(${i.note})`].filter(Boolean).join(" "),
                                    from_recipe_id: r.id,
                                  };
                                }),
                                { onSuccess: () => setAddedFor(r.id) },
                              )
                            }
                          >
                            {addedFor === r.id ? "En la lista ✓" : "+ A la lista"}
                          </button>
                        </>
                      )}
                    </div>
                  }
                />
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
