import type { RedditPost } from "@/lib/reddit";

function ago(ms: number): string {
  const d = Date.now() - ms;
  const h = Math.floor(d / 3.6e6);
  if (h < 1) return "à l'instant";
  if (h < 24) return `il y a ${h} h`;
  return `il y a ${Math.floor(h / 24)} j`;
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
          <span className="font-medium text-purple-soft">r/{post.sub}</span>
          {post.flair && (
            <span className="rounded bg-purple/15 px-1.5 py-0.5 text-[10px] font-semibold text-purple-soft">
              {post.flair}
            </span>
          )}
        </div>
        <p className="mt-1 line-clamp-2 text-sm font-medium leading-snug text-white">{post.title}</p>
        <div className="mt-2 text-xs text-muted">
          u/{post.author} · {ago(post.publishedAt)}
        </div>
      </div>
    </a>
  );
}
