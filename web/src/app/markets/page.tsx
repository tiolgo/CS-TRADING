import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SkinCard from "@/components/SkinCard";
import { getRepository, type CatalogQuery } from "@/lib/store/repository";
import { EXTERIORS, type SkinCategory } from "@/lib/types";

const PAGE_SIZE = 48;

const SORTS: { value: NonNullable<CatalogQuery["sort"]>; label: string }[] = [
  { value: "liquidity", label: "Liquidité" },
  { value: "price_asc", label: "Prix ↑" },
  { value: "price_desc", label: "Prix ↓" },
  { value: "name", label: "Nom" },
];
const CATEGORIES: { value: SkinCategory; label: string }[] = [
  { value: "normal", label: "Normal" },
  { value: "stattrak", label: "StatTrak™" },
  { value: "souvenir", label: "Souvenir" },
];

type SP = Record<string, string | string[] | undefined>;
const str = (sp: SP, k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
const num = (v: string | undefined) => {
  const n = v != null && v !== "" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : undefined;
};

function qstring(
  current: Record<string, string | undefined>,
  overrides: Record<string, string | number | undefined>,
): string {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...current, ...overrides })) {
    if (v != null && v !== "") u.set(k, String(v));
  }
  const s = u.toString();
  return s ? `?${s}` : "";
}

export default async function MarketsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const current = {
    q: str(sp, "q"),
    weapon: str(sp, "weapon"),
    exterior: str(sp, "exterior"),
    category: str(sp, "category"),
    rarity: str(sp, "rarity"),
    collection: str(sp, "collection"),
    sort: str(sp, "sort"),
    min: str(sp, "min"),
    max: str(sp, "max"),
  };
  const page = Math.max(1, parseInt(str(sp, "page") ?? "1", 10) || 1);

  const repo = getRepository();
  const { items, total, facets } = await repo.listCatalog({
    q: current.q,
    weapon: current.weapon || undefined,
    exterior: current.exterior || undefined,
    category: (current.category as SkinCategory) || undefined,
    rarity: current.rarity || undefined,
    collection: current.collection || undefined,
    sort: (current.sort as CatalogQuery["sort"]) || "liquidity",
    minPrice: num(current.min),
    maxPrice: num(current.max),
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  });

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const selectCls =
    "rounded border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none";

  return (
    <div className="min-h-full bg-zinc-950 text-zinc-100">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <h1 className="mb-4 text-2xl font-bold tracking-tight">Marchés</h1>

        {/* Filtres (formulaire GET natif, sans JS) */}
        <form action="/markets" className="mb-5 flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs text-zinc-500">Recherche</label>
            <input
              name="q"
              defaultValue={current.q}
              placeholder="Nom du skin…"
              className={`${selectCls} w-48`}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-zinc-500">Arme</label>
            <select name="weapon" defaultValue={current.weapon ?? ""} className={selectCls}>
              <option value="">Toutes</option>
              {facets.weapons.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-zinc-500">Usure</label>
            <select name="exterior" defaultValue={current.exterior ?? ""} className={selectCls}>
              <option value="">Toutes</option>
              {EXTERIORS.map((e) => (
                <option key={e} value={e}>
                  {e}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-zinc-500">Catégorie</label>
            <select name="category" defaultValue={current.category ?? ""} className={selectCls}>
              <option value="">Toutes</option>
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          {facets.rarities.length > 0 && (
            <div className="flex flex-col gap-1">
              <label className="text-xs text-zinc-500">Rareté</label>
              <select name="rarity" defaultValue={current.rarity ?? ""} className={selectCls}>
                <option value="">Toutes</option>
                {facets.rarities.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          )}
          {facets.collections.length > 0 && (
            <div className="flex flex-col gap-1">
              <label className="text-xs text-zinc-500">Collection</label>
              <select name="collection" defaultValue={current.collection ?? ""} className={selectCls}>
                <option value="">Toutes</option>
                {facets.collections.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="flex flex-col gap-1">
            <label className="text-xs text-zinc-500">Tri</label>
            <select name="sort" defaultValue={current.sort ?? "liquidity"} className={selectCls}>
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="rounded bg-amber-500 px-4 py-1.5 text-sm font-medium text-black hover:bg-amber-400"
          >
            Filtrer
          </button>
          {(current.q ||
            current.weapon ||
            current.exterior ||
            current.category ||
            current.rarity ||
            current.collection) && (
            <Link href="/markets" className="px-2 py-1.5 text-sm text-zinc-400 hover:text-zinc-100">
              Réinitialiser
            </Link>
          )}
        </form>

        <p className="mb-3 text-sm text-zinc-500">
          {total.toLocaleString("fr-FR")} skin{total > 1 ? "s" : ""} · page {page}/{pages}
        </p>

        {items.length === 0 ? (
          <p className="rounded-lg border border-zinc-800 bg-zinc-900 p-6 text-zinc-400">
            Aucun résultat. As-tu lancé <code className="text-zinc-300">npm run catalog</code> ?
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((s) => (
              <li key={s.slug}>
                <SkinCard skin={s} />
              </li>
            ))}
          </ul>
        )}

        {/* Pagination */}
        {pages > 1 && (
          <div className="mt-6 flex items-center justify-center gap-3 text-sm">
            {page > 1 ? (
              <Link
                href={`/markets${qstring(current, { page: page - 1 })}`}
                className="rounded border border-zinc-700 px-3 py-1.5 hover:border-amber-500"
              >
                ← Précédent
              </Link>
            ) : (
              <span className="rounded border border-zinc-800 px-3 py-1.5 text-zinc-600">
                ← Précédent
              </span>
            )}
            <span className="text-zinc-500">
              {page} / {pages}
            </span>
            {page < pages ? (
              <Link
                href={`/markets${qstring(current, { page: page + 1 })}`}
                className="rounded border border-zinc-700 px-3 py-1.5 hover:border-amber-500"
              >
                Suivant →
              </Link>
            ) : (
              <span className="rounded border border-zinc-800 px-3 py-1.5 text-zinc-600">
                Suivant →
              </span>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
