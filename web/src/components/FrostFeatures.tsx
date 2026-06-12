import Link from "next/link";

/**
 * Section de marque : Frost incarne les trois piliers du produit.
 * Chaque pose A DU SENS (longue-vue = scanner, drapeau = portfolio, sommet = leaderboard).
 */
const FEATURES = [
  {
    img: "find",
    kicker: "The scout",
    title: "Deals before anyone else",
    desc: "Frost glasses every listing on the mountain and flags skins priced under their own market history.",
    cta: "Open the deal scanner",
    href: "/deals",
  },
  {
    img: "hero",
    kicker: "The climb",
    title: "Plant your flag",
    desc: "Import your Steam inventory in one click and watch your portfolio's value climb, day after day.",
    cta: "Track my portfolio",
    href: "/portfolio",
  },
  {
    img: "summit",
    kicker: "The summit",
    title: "Claim the top",
    desc: "Go public and take your place on the board of the most valuable portfolios in the community.",
    cta: "See the leaderboard",
    href: "/leaderboard",
  },
];

export default function FrostFeatures() {
  return (
    <section className="relative pt-28">
      <div className="mb-16 text-center">
        <span className="t-kicker">The expedition</span>
        <h2 className="t-h2 mt-3 text-balance text-3xl sm:text-4xl">
          Frost works the <span className="text-gradient">mountain</span> for you
        </h2>
      </div>

      <div className="grid gap-16 sm:gap-6 lg:grid-cols-3">
        {FEATURES.map((f) => (
          <Link
            key={f.img}
            href={f.href}
            className="group relative flex flex-col items-center rounded-3xl glass px-7 pb-7 pt-20 text-center lift hover:glow-purple"
          >
            {/* Frost dépasse de la carte : composition voulue, pas un sticker */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/yeti/frost-${f.img}.webp`}
              alt=""
              width={176}
              height={176}
              loading="lazy"
              className="float-y absolute -top-16 h-40 w-40 object-contain drop-shadow-[0_20px_36px_rgba(65,199,214,0.25)] transition-transform duration-300 group-hover:scale-105"
            />
            <span className="t-kicker">{f.kicker}</span>
            <h3 className="t-h3 mt-2 text-xl text-white">{f.title}</h3>
            <p className="mt-2.5 text-sm leading-relaxed text-muted">{f.desc}</p>
            <span className="mt-5 text-sm font-semibold text-accent transition-transform duration-200 group-hover:translate-x-1">
              {f.cta} →
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
