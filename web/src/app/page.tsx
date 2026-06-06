import SiteHeader from "@/components/SiteHeader";
import Landing from "@/components/Landing";

export default function Home() {
  return (
    <div className="min-h-full bg-zinc-950">
      <SiteHeader />
      <Landing />
    </div>
  );
}
