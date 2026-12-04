import { createClient } from "@supabase/supabase-js";

/**
 * Client "anonyme" : pour les lectures publiques (paramètres, règlement, disponibilités).
 * Il n'a que les droits donnés par la RLS au rôle anon.
 */
export function createPublicClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
