import { createBrowserClient } from "@supabase/ssr";
import { supabaseUrl, supabaseAnonKey } from "./config";

/** Client Supabase côté navigateur (composants client : login, auth state, watchlist). */
export function createSupabaseBrowser() {
  return createBrowserClient(supabaseUrl()!, supabaseAnonKey()!);
}
