import { buyLinks } from "@/lib/affiliate";
import { Icon } from "./Icon";

/** Boutons d'achat (affiliation) vers les marketplaces pour un skin. */
export default function BuyLinks({ mhn }: { mhn: string }) {
  return (
    <div className="mb-5 flex flex-wrap items-center gap-2">
      <span className="text-xs font-medium uppercase tracking-wide text-muted">Acheter :</span>
      {buyLinks(mhn).map((l) => (
        <a
          key={l.id}
          href={l.url}
          target="_blank"
          rel="noopener nofollow sponsored"
          className="flex items-center gap-1.5 rounded-full border border-line bg-white/5 px-4 py-1.5 text-sm font-medium text-white transition-colors hover:border-purple/50 hover:bg-white/10"
        >
          {l.label}
          <Icon name="external" className="h-3.5 w-3.5 text-muted" />
        </a>
      ))}
    </div>
  );
}
