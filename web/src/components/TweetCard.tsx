import type { Tweet } from "@/lib/tweets";

function formatLikes(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(n);
}

export default function TweetCard({ t }: { t: Tweet }) {
  return (
    <article className="flex flex-col rounded-2xl glass p-5">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-purple/20 font-display text-sm font-bold text-purple-soft">
          {t.author.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-white">{t.author}</div>
          <div className="truncate text-xs text-muted">@{t.handle}</div>
        </div>
        <svg viewBox="0 0 24 24" className="ml-auto h-4 w-4 shrink-0 fill-muted" aria-hidden>
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24h-6.66l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Z" />
        </svg>
      </div>

      <p className="mt-3 flex-1 text-sm leading-relaxed text-zinc-200">{t.text}</p>

      <div className="mt-4 flex items-center gap-2 text-xs text-muted">
        <span className="text-purple-soft">♥</span>
        {formatLikes(t.likes)}
        <span>· {t.date}</span>
      </div>
    </article>
  );
}
