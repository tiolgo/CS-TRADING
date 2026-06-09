import { Icon, type IconName } from "./Icon";

/** État vide soigné : icône + message + action optionnelle. */
export default function EmptyState({
  icon = "search",
  title,
  sub,
  action,
}: {
  icon?: IconName;
  title: string;
  sub?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl glass p-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/5 text-muted">
        <Icon name={icon} className="h-6 w-6" />
      </div>
      <p className="font-display text-lg font-semibold">{title}</p>
      {sub && <p className="max-w-sm text-sm text-muted">{sub}</p>}
      {action}
    </div>
  );
}
