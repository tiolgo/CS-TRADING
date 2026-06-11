"use client";

import { useEffect, useState } from "react";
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

  // Erreur renvoyée par le callback Steam (?steam_error=...).
  useEffect(() => {
    const err = new URLSearchParams(window.location.search).get("steam_error");
    if (err) setMsg(err);
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    const supabase = createSupabaseBrowser();
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setMsg("Account created. If email confirmation is enabled, confirm it, then sign in.");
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

  const inputCls =
    "rounded-lg border border-line bg-surface px-3 py-2.5 text-sm text-white placeholder:text-muted focus:border-purple/50 focus:outline-none";

  return (
    <div className="min-h-screen text-white">
      <SiteHeader />
      <main className="mx-auto flex max-w-md flex-col px-4 pb-20 pt-32">
        <h1 className="mb-6 font-display text-3xl font-bold tracking-tight">
          {mode === "signin" ? "Sign in" : "Create an account"}
        </h1>

        {!configured ? (
          <p className="rounded-xl border border-purple/30 bg-purple/10 p-4 text-sm text-purple-soft">
            Authentication is not configured yet.
          </p>
        ) : (
          <>
            {/* Voie principale : Steam (1 clic, importe ton inventaire automatiquement) */}
            <a
              href="/api/auth/steam"
              className="flex items-center justify-center gap-3 rounded-2xl border border-line bg-[#171a21] px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:border-white/30"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
                <path d="M12 2a10 10 0 0 0-9.97 9.24l5.36 2.21a2.83 2.83 0 0 1 1.6-.49h.14l2.39-3.45v-.05a3.78 3.78 0 1 1 3.78 3.78h-.09l-3.4 2.43v.12a2.83 2.83 0 1 1-5.66 0v-.06L2.3 14.16A10 10 0 1 0 12 2Zm-4.4 13.9-1.23-.51a2.12 2.12 0 0 0 3.94.21 2.13 2.13 0 0 0-1.15-2.78 2.1 2.1 0 0 0-1.6-.03l1.27.53a1.56 1.56 0 0 1-1.23 2.87Zm9.82-6.42a2.52 2.52 0 1 0-2.52 2.52 2.52 2.52 0 0 0 2.52-2.52Zm-4.41 0a1.89 1.89 0 1 1 1.9 1.89 1.89 1.89 0 0 1-1.9-1.89Z" />
              </svg>
              Sign in through Steam
              <span className="rounded-full bg-up/15 px-2 py-0.5 text-[11px] font-semibold text-up">
                auto-imports your inventory
              </span>
            </a>
            <div className="my-4 flex items-center gap-3 text-xs text-muted">
              <span className="h-px flex-1 bg-line" />
              or with email
              <span className="h-px flex-1 bg-line" />
            </div>
            <form onSubmit={submit} className="flex flex-col gap-3 rounded-2xl glass p-6">
            <input type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
            <input
              type="password"
              required
              minLength={6}
              placeholder="Password (6+ characters)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputCls}
            />
            <button
              type="submit"
              disabled={loading}
              className="mt-1 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-white/90 disabled:opacity-50"
            >
              {loading ? "…" : mode === "signin" ? "Sign in" : "Create account"}
            </button>
          </form>
          </>
        )}

        {msg && <p className="mt-4 text-sm text-zinc-300">{msg}</p>}

        {configured && (
          <button
            onClick={() => {
              setMode(mode === "signin" ? "signup" : "signin");
              setMsg(null);
            }}
            className="mt-6 text-sm text-muted transition-colors hover:text-white"
          >
            {mode === "signin" ? "No account? Create one" : "Already have an account? Sign in"}
          </button>
        )}
      </main>
    </div>
  );
}
