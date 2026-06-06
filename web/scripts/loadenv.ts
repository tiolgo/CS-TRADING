/**
 * Charge web/.env.local dans process.env pour les scripts CLI.
 * Next charge .env.local tout seul ; les scripts non — d'où ce helper.
 * À appeler tout en haut de main() (avant getRepository()).
 */
export function loadEnv(): void {
  const p = process as unknown as { loadEnvFile?: (path?: string) => void };
  try {
    p.loadEnvFile?.(".env.local");
  } catch {
    // Pas de .env.local => mode store JSON local. OK.
  }
}
