// Buzz "skins" depuis Reddit.
// En prod (Vercel), Reddit bloque le .rss public (IP datacenter -> 403/429) :
// on passe donc par l'API OAuth officielle (application-only, gratuite) si
// REDDIT_CLIENT_ID/SECRET sont définis. Sinon, repli sur le flux .rss (OK en local).
// Cache mémoire 10 min pour respecter les limites de Reddit.

/* eslint-disable @typescript-eslint/no-explicit-any */

export interface RedditPost {
  id: string;
  sub: string;
  flair: string | null;
  title: string;
  url: string;
  author: string;
  publishedAt: number; // epoch ms
  thumbnail: string | null;
}

const SUBS = ["csgomarketforum", "GlobalOffensiveTrade"];
const TTL_MS = 10 * 60 * 1000;
const UA = "web:cschart:v1.0 (buzz fetcher)";

let cache: { at: number; posts: RedditPost[] } | null = null;
let token: { value: string; exp: number } | null = null;

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&#x200B;/g, "");
}

function pick(re: RegExp, s: string): string {
  return (s.match(re) ?? [])[1] ?? "";
}

/* ----------------------------- API OAuth ----------------------------- */

async function getToken(): Promise<string | null> {
  const id = process.env.REDDIT_CLIENT_ID;
  const secret = process.env.REDDIT_CLIENT_SECRET;
  if (!id || !secret) return null;
  if (token && Date.now() < token.exp) return token.value;

  const basic = Buffer.from(`${id}:${secret}`).toString("base64");
  const res = await fetch("https://www.reddit.com/api/v1/access_token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": UA,
    },
    body: "grant_type=client_credentials",
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) throw new Error(`reddit token ${res.status}`);
  const j = (await res.json()) as { access_token: string; expires_in: number };
  token = { value: j.access_token, exp: Date.now() + (j.expires_in - 60) * 1000 };
  return token.value;
}

async function fetchSubOAuth(sub: string, tok: string): Promise<RedditPost[]> {
  const res = await fetch(`https://oauth.reddit.com/r/${sub}/top?t=week&limit=12&raw_json=1`, {
    headers: { Authorization: `bearer ${tok}`, "User-Agent": UA },
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) throw new Error(`reddit ${sub} ${res.status}`);
  const j = (await res.json()) as { data?: { children?: { data: any }[] } };

  return (j.data?.children ?? []).map((c, i) => {
    const d = c.data;
    const flairRaw = d.link_flair_text ? String(d.link_flair_text) : "";
    const flair = flairRaw ? flairRaw.replace(/[[\]]/g, "").trim().slice(0, 16).toUpperCase() : null;
    const thumb = typeof d.thumbnail === "string" && d.thumbnail.startsWith("http") ? d.thumbnail : null;
    return {
      id: d.id ? `t3_${d.id}` : `${sub}-${i}`,
      sub,
      flair,
      title: decodeEntities(String(d.title ?? "")).trim(),
      url: d.permalink ? `https://www.reddit.com${d.permalink}` : String(d.url ?? ""),
      author: String(d.author ?? ""),
      publishedAt: d.created_utc ? Math.round(Number(d.created_utc) * 1000) : Date.now(),
      thumbnail: thumb,
    };
  });
}

/* ------------------------------- RSS (repli) ------------------------------- */

async function fetchSubRss(sub: string): Promise<RedditPost[]> {
  const res = await fetch(`https://www.reddit.com/r/${sub}/top.rss?t=week`, {
    headers: { "User-Agent": UA },
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) throw new Error(`reddit ${sub} ${res.status}`);
  const xml = await res.text();
  const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map((m) => m[1]);

  return entries.map((e, i) => {
    const rawTitle = decodeEntities(pick(/<title>([\s\S]*?)<\/title>/, e)).trim();
    const flairMatch = rawTitle.match(/^\[([^\]]{1,16})\]\s*/);
    const flair = flairMatch ? flairMatch[1].toUpperCase() : null;
    const title = flairMatch ? rawTitle.slice(flairMatch[0].length) : rawTitle;
    const thumb = pick(/<media:thumbnail[^>]*url="([^"]+)"/, e) || pick(/<img[^>]*src="([^"]+)"/, e);
    const published = pick(/<published>([\s\S]*?)<\/published>/, e);
    return {
      id: pick(/<id>([\s\S]*?)<\/id>/, e) || `${sub}-${i}`,
      sub,
      flair,
      title,
      url: pick(/<link[^>]*href="([^"]+)"/, e),
      author: pick(/<name>([\s\S]*?)<\/name>/, e).replace(/^\/u\//, ""),
      publishedAt: published ? Date.parse(published) : Date.now(),
      thumbnail: thumb && thumb.startsWith("http") ? thumb : null,
    };
  });
}

/* ------------------------------- public ------------------------------- */

/** Posts skins les plus populaires de la semaine, mélangés entre subs. */
export async function fetchBuzz(limit = 6): Promise<RedditPost[]> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.posts.slice(0, limit);

  try {
    const tok = await getToken().catch(() => null);
    const fetcher = tok ? (s: string) => fetchSubOAuth(s, tok) : (s: string) => fetchSubRss(s);
    const lists = await Promise.all(SUBS.map((s) => fetcher(s).catch(() => [] as RedditPost[])));

    // Interclassement round-robin pour mélanger les subs.
    const merged: RedditPost[] = [];
    for (let i = 0; i < 12; i++) {
      for (const list of lists) if (list[i]) merged.push(list[i]);
    }
    if (merged.length) cache = { at: Date.now(), posts: merged };
    return (cache?.posts ?? merged).slice(0, limit);
  } catch {
    return cache?.posts.slice(0, limit) ?? [];
  }
}
