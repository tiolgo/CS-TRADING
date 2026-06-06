import type { User } from "@supabase/supabase-js";
import { createSupabaseServer } from "./supabase/server";
import { isSupabaseConfigured } from "./supabase/config";

/**
 * Utilisateur courant côté serveur, ou null.
 * Renvoie null si Supabase n'est pas configuré (mode dev local sans auth).
 */
export async function getCurrentUser(): Promise<User | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createSupabaseServer();
  const { data } = await supabase.auth.getUser();
  return data.user ?? null;
}
