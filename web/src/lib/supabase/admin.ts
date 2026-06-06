import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseUrl, supabaseServiceRoleKey } from "./config";

/**
 * Client admin (service role) — SERVEUR UNIQUEMENT. Bypasse la RLS.
 * Utilisé par le store de prod (SupabaseRepository) et les scripts d'ingestion.
 * Ne JAMAIS importer ce module dans un composant client.
 */
export function createSupabaseAdmin(): SupabaseClient {
  const url = supabaseUrl();
  const key = supabaseServiceRoleKey();
  if (!url || !key) {
    throw new Error("Supabase admin non configuré (URL / SERVICE_ROLE manquantes).");
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
