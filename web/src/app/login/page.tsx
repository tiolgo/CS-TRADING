"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import { createSupabaseBrowser } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const configured = isSupabaseConfigured();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    const supabase = createSupabaseBrowser();
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setMsg("Compte créé. Si la confirmation email est activée, valide-la, puis connecte-toi.");
        setMode("signin");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.push("/");
        router.refresh();
      }
    } catch (err) {
      setMsg((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-full bg-zinc-950 text-zinc-100">
      <SiteHeader />
      <main className="mx-auto flex max-w-md flex-col px-4 py-16">
        <h1 className="mb-6 text-2xl font-bold tracking-tight">
          {mode === "signin" ? "Connexion" : "Créer un compte"}
        </h1>

        {!configured ? (
          <p className="rounded-lg border border-amber-600/40 bg-amber-500/10 p-4 text-sm text-amber-300">
            Supabase n&apos;est pas encore configuré. Renseigne <code>web/.env.local</code> et exécute{" "}
            <code>web/supabase/schema.sql</code> (voir <code>context.md</code> §8).
          </p>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-3">
            <input
              type="email"
              required
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="Mot de passe (6+ caractères)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="rounded border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-full bg-amber-500 px-4 py-2.5 text-sm font-semibold text-black hover:bg-amber-400 disabled:opacity-50"
            >
              {loading ? "…" : mode === "signin" ? "Se connecter" : "Créer le compte"}
            </button>
          </form>
        )}

        {msg && <p className="mt-4 text-sm text-zinc-300">{msg}</p>}

        {configured && (
          <button
            onClick={() => {
              setMode(mode === "signin" ? "signup" : "signin");
              setMsg(null);
            }}
            className="mt-6 text-sm text-zinc-400 hover:text-zinc-100"
          >
            {mode === "signin"
              ? "Pas de compte ? Créer un compte"
              : "Déjà un compte ? Se connecter"}
          </button>
        )}
      </main>
    </div>
  );
}
