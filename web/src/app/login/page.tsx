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
