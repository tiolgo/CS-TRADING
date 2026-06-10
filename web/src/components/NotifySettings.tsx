"use client";

import { useEffect, useState } from "react";

/** Réglages des canaux de notification (Discord webhook, Telegram chat id). */
export default function NotifySettings() {
  const [discord, setDiscord] = useState("");
  const [telegram, setTelegram] = useState("");
  const [dailyBrief, setDailyBrief] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const r = await fetch("/api/notify-settings", { cache: "no-store" });
      if (r.ok) {
        const d = await r.json();
        setDiscord(d.discordWebhook ?? "");
        setTelegram(d.telegramChatId ?? "");
        setDailyBrief(!!d.dailyBrief);
      }
    })();
  }, []);

  async function save() {
    setBusy(true);
    setMsg(null);
    const r = await fetch("/api/notify-settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ discordWebhook: discord, telegramChatId: telegram, dailyBrief }),
    });
    const d = await r.json().catch(() => ({}));
    setMsg(r.ok ? "Saved ✓" : (d.error ?? "Error"));
    setBusy(false);
  }

  const input =
    "w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-white placeholder:text-muted focus:border-purple/50 focus:outline-none";

  return (
    <div className="mb-6 rounded-2xl glass p-5">
      <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-muted">Notifications</h2>
      <p className="mb-3 text-xs text-muted">
        Get your alerts on Discord. Create a webhook in your server (Channel settings → Integrations →
        Webhooks) and paste the URL. Telegram is optional.
      </p>
      <div className="space-y-3">
        <div>
          <label className="text-xs text-muted">Discord webhook</label>
          <input
            value={discord}
            onChange={(e) => setDiscord(e.target.value)}
            placeholder="https://discord.com/api/webhooks/…"
            className={`mt-1 ${input}`}
          />
        </div>
        <div>
          <label className="text-xs text-muted">Telegram chat id (optional)</label>
          <input
            value={telegram}
            onChange={(e) => setTelegram(e.target.value)}
            placeholder="e.g. 123456789"
            className={`mt-1 ${input}`}
          />
        </div>
      </div>
      <label className="mt-3 flex cursor-pointer items-center gap-2.5 text-sm text-zinc-300">
        <input
          type="checkbox"
          checked={dailyBrief}
          onChange={(e) => setDailyBrief(e.target.checked)}
          className="h-4 w-4"
        />
        Send me a daily morning brief on Discord (market pulse + your portfolio)
      </label>
      <div className="mt-3 flex items-center gap-3">
        <button
          onClick={save}
          disabled={busy}
          className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-ink hover:bg-white/90 disabled:opacity-50"
        >
          {busy ? "…" : "Save"}
        </button>
        {msg && <span className="text-sm text-accent">{msg}</span>}
      </div>
    </div>
  );
}
