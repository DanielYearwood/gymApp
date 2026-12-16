import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";

export type BodyweightEntry = { id: string; measured_at: string; weight_kg: number };

const KEY = ["bodyweight"] as const;

/** Mediciones de peso corporal del usuario, de la más antigua a la más reciente. */
export function useBodyweight() {
  return useQuery({
    queryKey: KEY,
    queryFn: async (): Promise<BodyweightEntry[]> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("bodyweight_logs")
        .select("id, measured_at, weight_kg")
        .order("measured_at", { ascending: false })
        .limit(180);
      if (error) throw error;
      return (data ?? [])
        .map((r: any) => ({ ...r, weight_kg: Number(r.weight_kg) }))
        .reverse();
    },
  });
}

/** Guarda (o sustituye) la medición de un día. Una por día. */
export function useSaveBodyweight() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ date, kg }: { date: string; kg: number }) => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("session");
      const { error } = await supabase.from("bodyweight_logs").upsert(
        {
          owner_id: user.id,
          measured_at: date,
          weight_kg: Math.round(kg * 100) / 100,
        },
        { onConflict: "owner_id,measured_at" },
      );
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteBodyweight() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const supabase = createClient();
      const { error } = await supabase.from("bodyweight_logs").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
