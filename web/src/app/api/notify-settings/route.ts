import type { NextRequest } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

async function getUser() {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createSupabaseServer();
  const { data } = await supabase.auth.getUser();
  return data.user ?? null;
}

export async function GET() {
  const user = await getUser();
  if (!user) return Response.json({ error: "non authentifié" }, { status: 401 });
  const supabase = await createSupabaseServer();
  const { data } = await supabase
    .from("notification_settings")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();
  return Response.json({
    discordWebhook: data?.discord_webhook ?? "",
    telegramChatId: data?.telegram_chat_id ?? "",
    dailyBrief: data?.daily_brief ?? false,
  });
}

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user) return Response.json({ error: "non authentifié" }, { status: 401 });
  const body = (await req.json()) as {
    discordWebhook?: string;
    telegramChatId?: string;
    dailyBrief?: boolean;
  };

  const webhook = (body.discordWebhook ?? "").trim();
  if (webhook && !/^https:\/\/(discord\.com|discordapp\.com)\/api\/webhooks\//.test(webhook)) {
    return Response.json({ error: "Invalid Discord webhook." }, { status: 400 });
  }

  const supabase = await createSupabaseServer();
  const { error } = await supabase.from("notification_settings").upsert({
    user_id: user.id,
    discord_webhook: webhook || null,
    telegram_chat_id: (body.telegramChatId ?? "").trim() || null,
    daily_brief: !!body.dailyBrief,
    updated_at: new Date().toISOString(),
  });
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true });
}
