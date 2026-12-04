import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * À appeler au début de chaque page et chaque action admin.
 * Vérifie côté serveur que l'utilisateur est connecté ET a le rôle "admin".
 * (Cacher un lien ne protège rien : c'est ce contrôle qui protège.)
 */
export async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || user.app_metadata?.role !== "admin") {
    redirect("/admin/login");
  }
  return { supabase, user };
}
