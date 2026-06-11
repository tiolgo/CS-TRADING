import type { SupabaseClient } from "@supabase/supabase-js";
import { sendPushToUser } from "./push";

/**
 * Envoie un message aux canaux configurés de l'utilisateur (Discord webhook, Telegram, Web Push).
 * Best-effort : les échecs sont silencieux. Lecture via le client admin (bypass RLS).
 */
export async function notifyUser(db: SupabaseClient, userId: string, text: string): Promise<void> {
  const { data } = await db
    .from("notification_settings")
    .select("discord_webhook,telegram_chat_id")
    .eq("user_id", userId)
    .maybeSingle();

  const tasks: Promise<unknown>[] = [
    // Web push sur tous les appareils abonnés (mobile inclus).
    sendPushToUser(db, userId, {
      title: "cschart",
      body: text.split("\n")[0],
      url: text.match(/https?:\/\/\S+/)?.[0],
    }).catch(() => {}),
  ];
  if (!data) {
    await Promise.all(tasks);
    return;
  }
  if (data.discord_webhook) {
    tasks.push(
      fetch(data.discord_webhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: text }),
        signal: AbortSignal.timeout(6000),
      }).catch(() => {}),
    );
  }
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (token && data.telegram_chat_id) {
    tasks.push(
      fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: data.telegram_chat_id, text }),
        signal: AbortSignal.timeout(6000),
      }).catch(() => {}),
    );
  }
  await Promise.all(tasks);
}
