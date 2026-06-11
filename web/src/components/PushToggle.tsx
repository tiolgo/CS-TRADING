"use client";

import { useEffect, useState } from "react";

function b64ToUint8(base64: string): Uint8Array {
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

/** Notifications push sur cet appareil (mobile inclus) : le moteur de rétention. */
export default function PushToggle() {
  const [supported, setSupported] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) return;
    setSupported(true);
    navigator.serviceWorker.register("/sw.js").then(async (reg) => {
      const sub = await reg.pushManager.getSubscription();
      setEnabled(!!sub);
    });
  }, []);

  async function toggle() {
    if (busy) return;
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.ready;
      const existing = await reg.pushManager.getSubscription();
      if (existing) {
        await fetch("/api/push/subscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: existing.endpoint }),
        });
        await existing.unsubscribe();
        setEnabled(false);
      } else {
        const perm = await Notification.requestPermission();
        if (perm !== "granted") return;
        const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
        if (!key) return;
        const sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: b64ToUint8(key) as BufferSource,
        });
        const res = await fetch("/api/push/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(sub.toJSON()),
        });
        if (res.ok) setEnabled(true);
        else await sub.unsubscribe();
      }
    } finally {
      setBusy(false);
    }
  }

  if (!supported) return null;

  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl glass p-5">
      <div>
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Push notifications</h2>
        <p className="mt-1 text-xs text-muted">Get alerts on this device, even when the site is closed.</p>
      </div>
      <button
        onClick={toggle}
        disabled={busy}
        className={`rounded-full px-5 py-2 text-sm font-semibold transition-colors disabled:opacity-50 ${
          enabled ? "border border-emerald-500/40 bg-emerald-500/10 text-emerald-300" : "bg-white text-ink hover:bg-white/90"
        }`}
      >
        {busy ? "…" : enabled ? "Enabled ✓ (tap to disable)" : "Enable on this device"}
      </button>
    </div>
  );
}
