import { verify as cryptoVerify, createPublicKey } from "crypto";
import { getRepository } from "@/lib/store/repository";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

/**
 * Bot Discord en mode HTTP interactions (aucun serveur gateway requis).
 * Commande /skin <name> → prix + lien + carte chart. Chaque réponse postée
 * dans un serveur tiers est une pub cschart.
 * Env requis : DISCORD_PUBLIC_KEY (l'app Discord pointe vers cette URL).
 */

function verifySignature(publicKeyHex: string, signature: string, timestamp: string, body: string): boolean {
  try {
    // Clé Ed25519 brute (32 octets hex) → DER SPKI.
    const der = Buffer.concat([
      Buffer.from("302a300506032b6570032100", "hex"),
      Buffer.from(publicKeyHex, "hex"),
    ]);
    const key = createPublicKey({ key: der, format: "der", type: "spki" });
    return cryptoVerify(null, Buffer.from(timestamp + body), key, Buffer.from(signature, "hex"));
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  const publicKey = process.env.DISCORD_PUBLIC_KEY;
  if (!publicKey) return Response.json({ error: "bot not configured" }, { status: 503 });

  const signature = req.headers.get("x-signature-ed25519") ?? "";
  const timestamp = req.headers.get("x-signature-timestamp") ?? "";
  const body = await req.text();
  if (!verifySignature(publicKey, signature, timestamp, body)) {
    return new Response("invalid request signature", { status: 401 });
  }

  const interaction = JSON.parse(body);

  // PING de vérification Discord.
  if (interaction.type === 1) return Response.json({ type: 1 });

  // Slash command.
  if (interaction.type === 2 && interaction.data?.name === "skin") {
    const q = (interaction.data.options?.[0]?.value as string) ?? "";
    try {
      const { items } = await getRepository().listCatalog({ q, sort: "liquidity", limit: 1 });
      const s = items[0];
      if (!s) {
        return Response.json({
          type: 4,
          data: { content: `No skin found for “${q}”.`, flags: 64 },
        });
      }
      const name = `${s.isSpecial ? "★ " : ""}${s.weapon} | ${s.name}`;
      const url = `${SITE_URL}/skin/${s.slug}`;
      return Response.json({
        type: 4,
        data: {
          embeds: [
            {
              title: name,
              url,
              description: `${s.exterior}${s.price != null ? ` · **$${s.price.toFixed(2)}**` : ""}${
                s.quantity != null ? ` · ${s.quantity} listed` : ""
              }`,
              image: { url: `${url}/opengraph-image` },
              color: 0xd4af37,
              footer: {
                text: "cschart.com, every CS2 skin charted live",
                icon_url: `${SITE_URL}/yeti/frost-avatar-256.png`,
              },
            },
          ],
        },
      });
    } catch {
      return Response.json({ type: 4, data: { content: "Temporary error, try again.", flags: 64 } });
    }
  }

  return Response.json({ type: 4, data: { content: "Unknown command.", flags: 64 } });
}
