import { createSupabaseServer } from "./supabase/server";
import { isSupabaseConfigured } from "./supabase/config";

export type Tier = "free" | "tier1" | "tier2";

/** Tier de l'utilisateur courant (serveur). "free" si non connecté / non configuré. */
export async function getCurrentTier(): Promise<Tier> {
  if (!isSupabaseConfigured()) return "free";
  const supabase = await createSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return "free";
  const { data } = await supabase.from("profiles").select("tier").eq("id", user.id).maybeSingle();
  return (data?.tier as Tier) ?? "free";
}
