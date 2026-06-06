// Accès paresseux aux variables d'env Supabase (lecture à l'appel, pas à l'import,
// pour que les scripts puissent charger .env.local avant usage).
// NEXT_PUBLIC_* sont inlinées côté client par Next ; la service role reste serveur-only.

export function supabaseUrl(): string | undefined {
  return process.env.NEXT_PUBLIC_SUPABASE_URL;
}
export function supabaseAnonKey(): string | undefined {
  return process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
}
export function supabaseServiceRoleKey(): string | undefined {
  return process.env.SUPABASE_SERVICE_ROLE_KEY;
}

/** Auth/lecture publique configurables (URL + anon key présentes). */
export function isSupabaseConfigured(): boolean {
  return !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

/** Écritures serveur / store de prod configurables (URL + service role présentes). */
export function isSupabaseAdminConfigured(): boolean {
  return !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}
