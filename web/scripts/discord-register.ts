/**
 * Enregistre la commande slash /skin du bot Discord (global).
 * Env requis : DISCORD_APP_ID, DISCORD_BOT_TOKEN.
 *
 *   npm run discord:register
 */
import { loadEnv } from "./loadenv";

async function main() {
  loadEnv();
  const appId = process.env.DISCORD_APP_ID;
  const token = process.env.DISCORD_BOT_TOKEN;
  if (!appId || !token) {
    console.error("❌ DISCORD_APP_ID et DISCORD_BOT_TOKEN requis dans web/.env.local");
    process.exit(1);
  }

  const res = await fetch(`https://discord.com/api/v10/applications/${appId}/commands`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bot ${token}` },
    body: JSON.stringify([
      {
        name: "skin",
        description: "Price & live chart for a CS2 skin",
        options: [
          { type: 3, name: "name", description: "Skin name (e.g. AK-47 Redline)", required: true },
        ],
      },
    ]),
  });
  if (!res.ok) {
    console.error(`❌ Discord ${res.status}:`, await res.text());
    process.exit(1);
  }
  console.log("✅ Commande /skin enregistrée (peut prendre ~1h pour propager).");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
