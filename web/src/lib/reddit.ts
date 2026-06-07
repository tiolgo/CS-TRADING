// Buzz "skins" depuis les flux RSS Reddit (gratuit, sans clé).
// top.rss?t=week est déjà trié par upvotes => l'ordre du flux = les plus populaires.
// Cache mémoire 10 min pour respecter les limites de Reddit.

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
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/124";

let cache: { at: number; posts: RedditPost[] } | null = null;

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

async function fetchSub(sub: string): Promise<RedditPost[]> {
  const res = await fetch(`https://www.reddit.com/r/${sub}/top.rss?t=week`, {
    headers: { "User-Agent": UA },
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

/** Posts skins les plus populaires de la semaine, mélangés entre subs. */
export async function fetchBuzz(limit = 6): Promise<RedditPost[]> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.posts.slice(0, limit);

  try {
    const lists = await Promise.all(
      SUBS.map((s) => fetchSub(s).catch(() => [] as RedditPost[])),
    );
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
