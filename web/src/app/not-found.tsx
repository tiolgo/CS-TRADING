import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import Ridgeline from "@/components/Ridgeline";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col text-white">
      <SiteHeader />
      <main className="flex flex-1 flex-col items-center justify-center px-4 pt-16 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/yeti/frost-notfound.webp"
          alt=""
          width={200}
          height={200}
          className="float-y h-48 w-48 object-contain drop-shadow-[0_16px_40px_rgba(65,199,214,0.22)]"
        />
        <h1 className="t-h1 mt-6 text-4xl sm:text-5xl">You&apos;re off the map</h1>
        <p className="mt-3 max-w-md text-muted">
          Even Frost can&apos;t find this page. The skin may have moved, or the trail never existed.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-white/90"
          >
            Back to base camp
          </Link>
          <Link
            href="/markets"
            className="rounded-full border border-line px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:border-white/40"
          >
            Browse markets
          </Link>
        </div>
      </main>
      <Ridgeline />
    </div>
  );
}
