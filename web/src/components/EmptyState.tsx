import { Icon, type IconName } from "./Icon";

export type FrostPose = "empty" | "find" | "summit" | "notfound" | "hero";

/** État vide avec Frost, la mascotte (ou icône en repli). */
export default function EmptyState({
  icon = "search",
  frost = "empty",
  title,
  sub,
  action,
}: {
  icon?: IconName;
  /** Pose de la mascotte ; null = icône classique. */
  frost?: FrostPose | null;
  title: string;
  sub?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl glass p-12 text-center">
      {frost ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/yeti/frost-${frost}.webp`}
          alt=""
          width={120}
          height={120}
          loading="lazy"
          className="float-y h-28 w-28 object-contain drop-shadow-[0_12px_24px_rgba(65,199,214,0.18)]"
        />
      ) : (
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/5 text-muted">
          <Icon name={icon} className="h-6 w-6" />
        </div>
      )}
      <p className="font-display text-lg font-semibold">{title}</p>
      {sub && <p className="max-w-sm text-sm text-muted">{sub}</p>}
      {action}
    </div>
  );
}
