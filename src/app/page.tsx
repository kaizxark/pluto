import Link from "next/link";
import { Suspense } from "react";
import { getHomePrimaryFeed } from "@/lib/music-api";
import HeroCarousel from "@/components/HeroCarousel";
import HomeCardRow from "@/components/HomeCardRow";
import ContinueListening from "@/components/ContinueListening";
import PersonalizedForYou from "@/components/PersonalizedForYou";
import DeferredHomeRows from "@/components/DeferredHomeRows";

export const revalidate = 1200;

const QUICK_GENRES = [
  "Pop",
  "Hip-Hop",
  "R&B",
  "Electronic",
  "Rock",
  "Indie",
  "K-Pop",
  "Bollywood",
  "Chill",
  "Workout",
  "Focus",
  "Party",
  "Jazz",
  "Classical",
];

export default async function HomePage() {
  const { heroSlides, newDrops, top10 } = await getHomePrimaryFeed();

  return (
    <div className="mw-home-page-enter w-full space-y-8 sm:space-y-10 pb-8">
      <HeroCarousel slides={heroSlides} />

      <div className="mw-home-stagger w-full space-y-9 sm:space-y-11 px-4 sm:px-6 lg:px-10 xl:px-14">
        <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 scroll-pl-4 pb-1 sm:-mx-6 sm:px-6 sm:scroll-pl-6 lg:-mx-10 lg:px-10 lg:scroll-pl-10 xl:-mx-14 xl:px-14 xl:scroll-pl-14">
          {QUICK_GENRES.map((genre) => (
            <Link
              key={genre}
              href={`/search?genre=${encodeURIComponent(genre)}`}
              className="mw-interactive apple-glass-pill shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold text-white/70 transition hover:bg-white/[0.12] hover:text-white"
            >
              {genre}
            </Link>
          ))}
        </div>

        <ContinueListening />

        <PersonalizedForYou />

        <HomeCardRow
          title="New drops"
          subtitle="Fresh songs, albums, and music videos, filtered your way."
          items={newDrops}
          filterable
        />

        <HomeCardRow
          title="Top 10 on Pluto today"
          subtitle="What everyone is streaming right now."
          items={top10}
          ranked
        />

        <Suspense
          fallback={
            <div className="space-y-3 animate-pulse" aria-label="Loading more music">
              <div className="h-7 w-64 rounded-lg bg-white/[0.06]" />
              <div className="h-56 rounded-2xl bg-white/[0.04]" />
            </div>
          }
        >
          <DeferredHomeRows />
        </Suspense>
      </div>
    </div>
  );
}
