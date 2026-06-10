import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SkinCard from "@/components/SkinCard";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import FilterSheet from "@/components/FilterSheet";
import { getRepository, type CatalogQuery } from "@/lib/store/repository";
import { EXTERIORS, type SkinCategory } from "@/lib/types";
import { SITE_URL } from "@/lib/seo";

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

const selectCls =
  "rounded-lg border border-line bg-surface px-3 py-2 text-sm text-white focus:border-purple/50 focus:outline-none";
const labelCls = "text-xs font-medium uppercase tracking-wide text-muted";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<SP>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const q = str(sp, "q");
  const weapon = str(sp, "weapon");
  const collection = str(sp, "collection");
  const title = q
    ? `Recherche : ${q}`
    : weapon
      ? `Skins ${weapon} — prix CS2`
      : collection
        ? `Collection ${collection} — prix CS2`
        : "Marchés — tous les skins CS2";
  const description =
    "Parcourez tous les skins Counter-Strike 2 : prix en direct, liquidité, rareté, collection. Filtres avancés et graphiques.";
  return { title, description, alternates: { canonical: `${SITE_URL}/markets` } };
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
  const hasFilters =
    current.q || current.weapon || current.exterior || current.category || current.rarity || current.collection;
  const activeFilters = [
    current.q,
    current.weapon,
    current.exterior,
    current.category,
    current.rarity,
    current.collection,
    current.min,
    current.max,
  ].filter(Boolean).length;

  return (
    <div className="min-h-screen text-white">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 pb-24 pt-24 sm:px-6">
        <PageHeader
          title="Marchés"
          sub={`${total.toLocaleString("fr-FR")} skin${total > 1 ? "s" : ""} · page ${page}/${pages}`}
        />

        {/* Filtres (en ligne sur desktop, en bottom sheet sur mobile) */}
        <FilterSheet activeCount={activeFilters}>
        <form action="/markets" className="mb-7 flex flex-wrap items-end gap-3 rounded-2xl glass p-4 sm:mb-7">
          <div className="flex flex-col gap-1.5">
            <label className={labelCls}>Recherche</label>
            <input name="q" defaultValue={current.q} placeholder="Nom du skin…" className={`${selectCls} w-48`} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className={labelCls}>Arme</label>
            <select name="weapon" defaultValue={current.weapon ?? ""} className={selectCls}>
              <option value="">Toutes</option>
              {facets.weapons.map((w) => (
                <option key={w} value={w}>{w}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className={labelCls}>Usure</label>
            <select name="exterior" defaultValue={current.exterior ?? ""} className={selectCls}>
              <option value="">Toutes</option>
              {EXTERIORS.map((e) => (
                <option key={e} value={e}>{e}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className={labelCls}>Catégorie</label>
            <select name="category" defaultValue={current.category ?? ""} className={selectCls}>
              <option value="">Toutes</option>
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>
          {facets.rarities.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <label className={labelCls}>Rareté</label>
              <select name="rarity" defaultValue={current.rarity ?? ""} className={selectCls}>
                <option value="">Toutes</option>
                {facets.rarities.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
          )}
          {facets.collections.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <label className={labelCls}>Collection</label>
              <select name="collection" defaultValue={current.collection ?? ""} className={selectCls}>
                <option value="">Toutes</option>
                {facets.collections.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          )}
          <div className="flex flex-col gap-1.5">
            <label className={labelCls}>Tri</label>
            <select name="sort" defaultValue={current.sort ?? "liquidity"} className={selectCls}>
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="rounded-lg bg-white px-5 py-2 text-sm font-semibold text-ink transition-colors hover:bg-white/90"
          >
            Filtrer
          </button>
          {hasFilters && (
            <Link href="/markets" className="px-2 py-2 text-sm text-muted transition-colors hover:text-white">
              Réinitialiser
            </Link>
          )}
        </form>
        </FilterSheet>

        {items.length === 0 ? (
          <EmptyState
            title="Aucun résultat"
            sub="Aucun skin ne correspond à ces filtres. Essaie d'élargir ta recherche."
          />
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
          <div className="mt-8 flex items-center justify-center gap-3 text-sm">
            {page > 1 ? (
              <Link
                href={`/markets${qstring(current, { page: page - 1 })}`}
                className="rounded-lg border border-line px-4 py-2 transition-colors hover:border-purple/50"
              >
                ← Précédent
              </Link>
            ) : (
              <span className="rounded-lg border border-line/50 px-4 py-2 text-zinc-600">← Précédent</span>
            )}
            <span className="text-muted">{page} / {pages}</span>
            {page < pages ? (
              <Link
                href={`/markets${qstring(current, { page: page + 1 })}`}
                className="rounded-lg border border-line px-4 py-2 transition-colors hover:border-purple/50"
              >
                Suivant →
              </Link>
            ) : (
              <span className="rounded-lg border border-line/50 px-4 py-2 text-zinc-600">Suivant →</span>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
