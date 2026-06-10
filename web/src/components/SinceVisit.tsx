import Link from "next/link";
import Change from "./Change";
import { Icon } from "./Icon";
import type { SinceVisit } from "@/lib/visit";

function ago(hours: number): string {
  if (hours < 24) return `${Math.round(hours)}h`;
  const d = Math.round(hours / 24);
  return `${d} day${d > 1 ? "s" : ""}`;
}

/** Bannière "while you were away" : ce qui a changé depuis la dernière visite. */
export default function SinceVisitBanner({ data }: { data: SinceVisit }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-2xl border border-purple/20 bg-purple/[0.06] px-4 py-3 text-sm">
      <span className="flex items-center gap-2 font-medium text-purple-soft">
        <Icon name="activity" className="h-4 w-4" />
        While you were away ({ago(data.hours)})
      </span>
      {data.compositeChange != null && (
        <span className="flex items-center gap-1.5 text-zinc-300">
          CS2 Composite <Change value={data.compositeChange} />
        </span>
      )}
      {data.alertsTriggered > 0 && (
        <Link href="/alerts" className="flex items-center gap-1.5 text-zinc-300 transition-colors hover:text-white">
          <Icon name="bell" className="h-3.5 w-3.5 text-accent" />
          {data.alertsTriggered} alert{data.alertsTriggered > 1 ? "s" : ""} triggered
          <span className="text-xs text-muted underline">review</span>
        </Link>
      )}
    </div>
  );
}
