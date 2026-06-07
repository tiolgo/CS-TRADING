import type { RedditPost } from "@/lib/reddit";

function ago(ms: number): string {
  const d = Date.now() - ms;
  const h = Math.floor(d / 3.6e6);
  if (h < 1) return "à l'instant";
  if (h < 24) return `il y a ${h} h`;
  return `il y a ${Math.floor(h / 24)} j`;
}

function RedditLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="currentColor" aria-hidden>
      <path d="M10 0C4.48 0 0 4.48 0 10s4.48 10 10 10 10-4.48 10-10S15.52 0 10 0zm5.01 9.06c.02.13.03.27.03.41 0 2.1-2.44 3.8-5.45 3.8s-5.45-1.7-5.45-3.8c0-.14.01-.28.04-.41a1.2 1.2 0 1 1 1.31-1.94 5.93 5.93 0 0 1 3.2-1.01l.6-2.83a.3.3 0 0 1 .36-.23l1.97.42a.85.85 0 1 1-.12.42l-1.76-.37-.54 2.54a5.93 5.93 0 0 1 3.16 1.01 1.2 1.2 0 1 1 1.31 1.94zM7.3 10.3a.85.85 0 1 0 1.7 0 .85.85 0 0 0-1.7 0zm4.78 2.02c-.5.5-1.45.54-1.78.54-.33 0-1.28-.04-1.78-.54a.19.19 0 0 0-.27.27c.6.6 1.74.65 2.05.65.31 0 1.46-.05 2.05-.65a.19.19 0 1 0-.27-.27zm.05-1.17a.85.85 0 1 0 0-1.7.85.85 0 0 0 0 1.7z" />
    </svg>
  );
}

export default function BuzzCard({ post }: { post: RedditPost }) {
  return (
    <a
      href={post.url}
      target="_blank"
      rel="noreferrer"
      className="flex gap-3 rounded-2xl glass p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-purple/40"
    >
      {post.thumbnail && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={post.thumbnail} alt="" className="h-16 w-16 shrink-0 rounded-lg object-cover" loading="lazy" />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 text-xs text-muted">
          <RedditLogo className="h-4 w-4 shrink-0 text-white" />
          <span className="font-medium text-white">r/{post.sub}</span>
          {post.flair && (
            <span className="truncate rounded bg-purple/15 px-1.5 py-0.5 text-[10px] font-semibold text-purple-soft">
              {post.flair}
            </span>
          )}
        </div>
        <p className="mt-1.5 line-clamp-2 text-sm font-medium leading-snug text-white">{post.title}</p>
        <div className="mt-2 text-xs text-muted">
          u/{post.author} · {ago(post.publishedAt)}
        </div>
      </div>
    </a>
  );
}
