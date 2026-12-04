import { createPublicClient } from "@/lib/supabase/public";
import type { Regulation, Settings } from "@/lib/types";

export async function getSettings(): Promise<Settings> {
  const sb = createPublicClient();
  const { data, error } = await sb.from("settings").select("*").eq("id", 1).single();
  if (error || !data) {
    throw new Error(
      "Impossible de lire les paramètres. Les scripts SQL ont-ils été exécutés ? " +
        (error?.message ?? "aucune ligne"),
    );
  }
  return data as Settings;
}

export async function getRegulations(): Promise<Regulation[]> {
  const sb = createPublicClient();
  const { data, error } = await sb.from("regulations").select("*").order("sort_order");
  if (error) throw new Error("Impossible de lire le règlement : " + error.message);
  return (data ?? []) as Regulation[];
}
