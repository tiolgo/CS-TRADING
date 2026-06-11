"use client";

import { useEffect, useState } from "react";

/** Opt-in profil public : username + toggle + lien partageable (moat réseau). */
export default function PublicProfileCard() {
  const [username, setUsername] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const r = await fetch("/api/profile", { cache: "no-store" });
      if (r.ok) {
        const d = await r.json();
        setUsername(d.username ?? "");
        setIsPublic(!!d.publicPortfolio);
      }
    })();
  }, []);

  async function save(nextPublic: boolean) {
    setBusy(true);
    setErr(null);
    setMsg(null);
    const r = await fetch("/api/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, publicPortfolio: nextPublic }),
    });
    const d = await r.json();
    if (!r.ok) setErr(d.error ?? "Error");
    else {
      setIsPublic(nextPublic);
      setMsg(nextPublic ? "You're live on the leaderboard ✓" : "Saved ✓");
    }
    setBusy(false);
  }

  const url = username ? `${typeof window !== "undefined" ? window.location.origin : ""}/u/${username}` : null;

  return (
    <div className="mt-6 rounded-2xl glass p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Public profile</h2>
          <p className="mt-1 text-xs text-muted">
            Show your portfolio on the{" "}
            <a href="/leaderboard" className="underline transition-colors hover:text-white">
              leaderboard
            </a>{" "}
            and get a shareable page. Buy prices and P&amp;L stay private.
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="username"
          maxLength={20}
          className="w-44 rounded-lg border border-line bg-surface px-3 py-2 text-sm text-white placeholder:text-muted focus:border-purple/50 focus:outline-none"
        />
        <button
          onClick={() => save(!isPublic)}
          disabled={busy || (!isPublic && !username.trim())}
          className={`rounded-full px-5 py-2 text-sm font-semibold transition-colors disabled:opacity-40 ${
            isPublic
              ? "border border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
              : "bg-white text-ink hover:bg-white/90"
          }`}
        >
          {busy ? "…" : isPublic ? "Public ✓ (tap to go private)" : "Go public"}
        </button>
        {isPublic && url && (
          <>
            <a href={url} className="text-sm text-accent underline" target="_blank" rel="noreferrer">
              View my page ↗
            </a>
            <button
              onClick={() => {
                navigator.clipboard.writeText(url);
                setMsg("Link copied ✓");
              }}
              className="text-sm text-muted transition-colors hover:text-white"
            >
              Copy link
            </button>
          </>
        )}
      </div>
      {err && <p className="mt-2 text-sm text-down">{err}</p>}
      {msg && <p className="mt-2 text-sm text-up">{msg}</p>}
    </div>
  );
}
