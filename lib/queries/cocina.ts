import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import type { Ingredient } from "@/lib/cocina/match";

export type RecipeIngredient = {
  ingredient_id: string;
  quantity: string;
  note: string | null;
  optional: boolean;
  position: number;
};

export type Recipe = {
  id: string;
  title_es: string;
  summary: string;
  minutes: number;
  difficulty: "sencilla" | "elaborada";
  meal: "desayuno" | "comida" | "snack" | "postre";
  tags: string[];
  servings: number;
  protein_g: number | null;
  image_url: string;
  image_credit: string;
  source_name: string;
  source_url: string;
  steps: string[];
  ingredients: RecipeIngredient[];
};

export type ShoppingItem = {
  id: string;
  ingredient_id: string | null;
  text: string;
  quantity: string | null;
  done: boolean;
  from_recipe_id: string | null;
  created_at: string;
};

const DAY = 24 * 60 * 60 * 1000;

/** Todo el recetario con sus ingredientes (cambia poco: caché larga). */
export function useRecipes() {
  return useQuery({
    queryKey: ["cocina", "recipes"],
    staleTime: DAY,
    queryFn: async (): Promise<Recipe[]> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("recipes")
        .select("*, ingredients:recipe_ingredients(ingredient_id, quantity, note, optional, position)")
        .order("title_es")
        .range(0, 4999);
      if (error) throw error;
      return ((data ?? []) as Recipe[]).map((r) => ({
        ...r,
        ingredients: [...(r.ingredients ?? [])].sort((a, b) => a.position - b.position),
      }));
    },
  });
}

export function useRecipe(id: string) {
  const all = useRecipes();
  return { ...all, data: all.data?.find((r) => r.id === id) };
}

export function useIngredients() {
  return useQuery({
    queryKey: ["cocina", "ingredients"],
    staleTime: DAY,
    queryFn: async (): Promise<Ingredient[]> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("ingredients")
        .select("id, name_es, aliases, is_staple, category")
        .order("name_es")
        .range(0, 4999);
      if (error) throw error;
      return (data ?? []) as Ingredient[];
    },
  });
}

/** Hogar compartido del usuario (null si no pertenece a ninguno). */
export function useHousehold() {
  return useQuery({
    queryKey: ["cocina", "household"],
    staleTime: DAY,
    queryFn: async (): Promise<{ id: string } | null> => {
      const supabase = createClient();
      const { data, error } = await supabase.from("households").select("id").limit(1).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

async function requireHousehold(): Promise<string> {
  const supabase = createClient();
  const { data, error } = await supabase.from("households").select("id").limit(1).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("Sin hogar asignado");
  return data.id;
}

// ── Despensa ────────────────────────────────────────────────────────────────
const PANTRY = ["cocina", "pantry"] as const;

export function usePantry() {
  return useQuery({
    queryKey: PANTRY,
    queryFn: async (): Promise<string[]> => {
      const supabase = createClient();
      const { data, error } = await supabase.from("pantry_items").select("ingredient_id");
      if (error) throw error;
      return (data ?? []).map((r: { ingredient_id: string }) => r.ingredient_id);
    },
  });
}

export function useAddPantry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ingredientIds: string[]) => {
      if (!ingredientIds.length) return;
      const household_id = await requireHousehold();
      const supabase = createClient();
      const { error } = await supabase
        .from("pantry_items")
        .upsert(
          ingredientIds.map((ingredient_id) => ({ household_id, ingredient_id })),
          { onConflict: "household_id,ingredient_id", ignoreDuplicates: true },
        );
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: PANTRY }),
  });
}

export function useRemovePantry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ingredientId: string) => {
      const supabase = createClient();
      const { error } = await supabase.from("pantry_items").delete().eq("ingredient_id", ingredientId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: PANTRY }),
  });
}

// ── Lista de la compra ──────────────────────────────────────────────────────
const SHOPPING = ["cocina", "shopping"] as const;

export function useShopping() {
  return useQuery({
    queryKey: SHOPPING,
    queryFn: async (): Promise<ShoppingItem[]> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("shopping_items")
        .select("id, ingredient_id, text, quantity, done, from_recipe_id, created_at")
        .order("created_at");
      if (error) throw error;
      return (data ?? []) as ShoppingItem[];
    },
  });
}

export type NewShoppingItem = {
  ingredient_id?: string;
  text: string;
  quantity?: string;
  from_recipe_id?: string;
};

/** Añade a la lista. Lo que ya está pendiente (mismo ingrediente) no se duplica. */
export function useAddShopping() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (items: NewShoppingItem[]) => {
      const household_id = await requireHousehold();
      const supabase = createClient();
      const { data: open, error: e1 } = await supabase
        .from("shopping_items")
        .select("ingredient_id")
        .eq("done", false)
        .not("ingredient_id", "is", null);
      if (e1) throw e1;
      const pending = new Set((open ?? []).map((r: { ingredient_id: string }) => r.ingredient_id));
      const seen = new Set<string>();
      const rows = items
        .filter((i) => {
          if (!i.ingredient_id) return true;
          if (pending.has(i.ingredient_id) || seen.has(i.ingredient_id)) return false;
          seen.add(i.ingredient_id);
          return true;
        })
        .map((i) => ({
          id: crypto.randomUUID(),
          household_id,
          ingredient_id: i.ingredient_id ?? null,
          text: i.text,
          quantity: i.quantity ?? null,
          from_recipe_id: i.from_recipe_id ?? null,
        }));
      for (const row of rows) {
        const { error } = await supabase.from("shopping_items").insert(row);
        // 23505: otro dispositivo lo añadió a la vez; ya está en la lista.
        if (error && error.code !== "23505") throw error;
      }
      return rows.length;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: SHOPPING }),
  });
}

export function useToggleShopping() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, done }: { id: string; done: boolean }) => {
      const supabase = createClient();
      const { error } = await supabase.from("shopping_items").update({ done }).eq("id", id);
      if (error && error.code !== "23505") throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: SHOPPING }),
  });
}

export function useClearDone() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const supabase = createClient();
      const { error } = await supabase.from("shopping_items").delete().eq("done", true);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: SHOPPING }),
  });
}

// ── Favoritas ───────────────────────────────────────────────────────────────
const FAVS = ["cocina", "favorites"] as const;

export function useFavorites() {
  return useQuery({
    queryKey: FAVS,
    queryFn: async (): Promise<string[]> => {
      const supabase = createClient();
      const { data, error } = await supabase.from("recipe_favorites").select("recipe_id");
      if (error) throw error;
      return (data ?? []).map((r: { recipe_id: string }) => r.recipe_id);
    },
  });
}

export function useToggleFavorite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ recipeId, on }: { recipeId: string; on: boolean }) => {
      const supabase = createClient();
      const { error } = on
        ? await supabase.from("recipe_favorites").upsert({ recipe_id: recipeId }, { ignoreDuplicates: true })
        : await supabase.from("recipe_favorites").delete().eq("recipe_id", recipeId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: FAVS }),
  });
}

// ── Fotos propias ───────────────────────────────────────────────────────────
const PHOTOS = ["cocina", "photos"] as const;

/** recipe_id → URL firmada de la foto propia del hogar. */
export function useRecipePhotos() {
  return useQuery({
    queryKey: PHOTOS,
    staleTime: 30 * 60 * 1000,
    queryFn: async (): Promise<Record<string, string>> => {
      const supabase = createClient();
      const { data, error } = await supabase.from("recipe_photos").select("recipe_id, path");
      if (error) throw error;
      if (!data?.length) return {};
      const { data: signed, error: e2 } = await supabase.storage
        .from("recipe-photos")
        .createSignedUrls(data.map((p) => p.path), 60 * 60);
      if (e2) throw e2;
      const out: Record<string, string> = {};
      data.forEach((p, i) => {
        const url = signed?.[i]?.signedUrl;
        if (url) out[p.recipe_id] = url;
      });
      return out;
    },
  });
}

export function useUploadRecipePhoto() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ recipeId, file }: { recipeId: string; file: File }) => {
      const household_id = await requireHousehold();
      const supabase = createClient();
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
      const path = `${household_id}/${recipeId}-${crypto.randomUUID()}.${ext}`;
      const { error: up } = await supabase.storage
        .from("recipe-photos")
        .upload(path, file, { contentType: file.type || "image/jpeg" });
      if (up) throw up;
      const { error } = await supabase
        .from("recipe_photos")
        .upsert({ household_id, recipe_id: recipeId, path }, { onConflict: "household_id,recipe_id" });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: PHOTOS }),
  });
}
