import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import AlertsManager from "@/components/AlertsManager";
import NotifySettings from "@/components/NotifySettings";
import PushToggle from "@/components/PushToggle";
import PageHeader from "@/components/PageHeader";
import { createSupabaseServer } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen text-white">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 pb-24 pt-24 sm:px-6">
        <PageHeader kicker="Account" title="My alerts" sub="Get notified the moment a skin hits your threshold." />
        {children}
      </main>
    </div>
  );
}

export default async function AlertsPage() {
  if (!isSupabaseConfigured()) {
    return (
      <Shell>
        <p className="text-muted">Authentication is not configured yet.</p>
      </Shell>
    );
  }

  const supabase = await createSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <Shell>
        <p className="mb-4 text-muted">Sign in to manage your alerts.</p>
        <Link
          href="/login"
          className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-white/90"
        >
          Sign in
        </Link>
      </Shell>
    );
  }

  return (
    <Shell>
      <PushToggle />
      <NotifySettings />
      <AlertsManager />
    </Shell>
  );
}
