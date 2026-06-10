import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import IndexChart from "@/components/IndexChart";
import Change from "@/components/Change";
import { INDICES } from "@/lib/indices";
import { getIndices } from "@/lib/home";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const def = INDICES.find((i) => i.id === id);
  if (!def) return { title: "Index not found" };
  const title = `${def.name} index — CS2 market`;
  const description = `Live chart and history of the ${def.name} index: the average price of its CS2 skin constituents, tracked by cschart.`;
  return {
    title,
    description,
    alternates: { canonical: `${SITE_URL}/index/${id}` },
    openGraph: { title, description, url: `${SITE_URL}/index/${id}` },
  };
}

export default async function IndexPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const def = INDICES.find((i) => i.id === id);
  if (!def) notFound();

  const indices = await getIndices();
  const live = indices.find((i) => i.id === id) ?? null;

  return (
    <div className="min-h-screen text-white">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 pb-24 pt-24 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="t-kicker">Market index</span>
            <h1 className="t-h1 mt-1 text-3xl sm:text-4xl">{def.name}</h1>
          </div>
          {live && (
            <div className="flex items-center gap-3 pb-1">
              <span className="t-num font-display text-3xl font-bold">
                ${live.level.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <Change value={live.change} />
            </div>
          )}
        </div>

        <div className="rounded-2xl glass p-3 sm:p-4">
          <IndexChart id={id} />
        </div>

        <p className="mt-4 text-xs text-muted">
          Average price of the index constituents, sampled continuously.{" "}
          <Link href="/methodology" className="underline transition-colors hover:text-white">
            Methodology
          </Link>
        </p>
      </main>
    </div>
  );
}
