import { createClient } from "@supabase/supabase-js";

/**
 * Client "service role" : contourne la RLS. Très puissant.
 * À utiliser UNIQUEMENT dans du code serveur (Server Actions).
 * Ne jamais importer ce fichier dans un composant "use client".
 * La clé n'a pas le préfixe NEXT_PUBLIC_, donc Next.js ne l'envoie jamais au navigateur.
 */
export function createServiceClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY manquante dans .env.local");
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
