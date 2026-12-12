import Link from "next/link";
import { Suspense } from "react";
import { getHomePrimaryFeed } from "@/lib/music-api";
import HeroCarousel from "@/components/HeroCarousel";
import HomeGreeting from "@/components/HomeGreeting";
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
    <div className="mw-home-page-enter w-full pb-24">
      <HomeGreeting />

      <div className="mw-home-stagger mt-5 w-full space-y-8 sm:space-y-10">
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto px-5 pb-1 sm:px-6 lg:px-10 xl:px-14">
          <Link
            href="/search"
            className="mw-interactive shrink-0 rounded-full bg-[#d9f45f] px-4 py-2 text-[12px] font-bold text-[#0b0b0c] transition active:scale-95"
          >
            All
          </Link>
          {QUICK_GENRES.map((genre) => (
            <Link
              key={genre}
              href={`/search?genre=${encodeURIComponent(genre)}`}
              className="mw-interactive shrink-0 rounded-full bg-[#1b1b1f] px-4 py-2 text-[12px] font-semibold text-white/70 ring-1 ring-white/[0.07] transition hover:text-white active:scale-95"
            >
              {genre}
            </Link>
          ))}
        </div>

        <HeroCarousel slides={heroSlides} />

        <div className="w-full space-y-9 px-5 sm:space-y-11 sm:px-6 lg:px-10 xl:px-14">

        <ContinueListening />

        <PersonalizedForYou />

        <HomeCardRow
          title="New drops"
          subtitle="Fresh songs, albums, and playlists, filtered your way."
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
    </div>
  );
}
