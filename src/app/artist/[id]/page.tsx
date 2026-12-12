import { notFound } from "next/navigation";
import { Radio, Users } from "lucide-react";
import { getArtistDetail, trackToCard } from "@/lib/music-api";
import CollectionActions from "@/components/CollectionActions";
import CollectionTrackList from "@/components/CollectionTrackList";
import ExpandableDescription from "@/components/ExpandableDescription";
import HomeCardRow from "@/components/HomeCardRow";
import type { MusicCardItem } from "@/lib/music-types";

export const revalidate = 1800;

export default async function ArtistPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const artist = await getArtistDetail(id);
  if (!artist) {
    notFound();
  }

  const albumCards: MusicCardItem[] = artist.albums.map((a) => ({
    id: a.id,
    kind: "album",
    title: a.title,
    subtitle: a.subtitle || artist.name,
    image: a.thumbnail,
    href: `/album/${encodeURIComponent(a.id)}`,
    badge: "Album",
  }));

  const singleCards: MusicCardItem[] = artist.singles.map((s) => ({
    id: s.id,
    kind: "album",
    title: s.title,
    subtitle: s.subtitle || artist.name,
    image: s.thumbnail,
    href: `/album/${encodeURIComponent(s.id)}`,
    badge: "Single",
  }));

  const videoCards: MusicCardItem[] = artist.videos.map(trackToCard);

  const similarCards: MusicCardItem[] = artist.similarArtists.map((sa) => ({
    id: sa.id,
    kind: "artist",
    title: sa.name,
    subtitle: sa.subscribers || "Artist",
    image: sa.thumbnail,
    href: `/artist/${encodeURIComponent(sa.id)}`,
    badge: "Artist",
  }));

  return (
    <div className="mw-page-enter mw-stagger w-full space-y-9 sm:space-y-11 pb-28">
      {/* Banner Artist Hero */}
      <section className="relative w-full overflow-hidden bg-[#07090f]">
        <div className="relative min-h-[340px] sm:min-h-[400px] flex items-end">
          {artist.bannerThumbnail || artist.thumbnail ? (
            <img
              src={artist.bannerThumbnail || artist.thumbnail}
              alt={artist.name}
              className="absolute inset-0 h-full w-full object-cover object-center opacity-75"
            />
          ) : null}
          <div className="hero-shade absolute inset-0" />

          <div className="relative z-10 w-full px-4 py-8 sm:px-6 sm:py-10 lg:px-10 xl:px-14 space-y-4">
            <div className="apple-glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white/90">
              <Radio className="h-3.5 w-3.5 text-[#d9f45f]" />
              Artist
              {artist.subscribers && (
                <>
                  <span className="text-white/40">·</span>
                  <span className="inline-flex items-center gap-1 font-mono normal-case">
                    <Users className="h-3 w-3" />
                    {artist.subscribers}
                  </span>
                </>
              )}
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white">
              {artist.name}
            </h1>

            {artist.description && (
              <ExpandableDescription
                text={artist.description}
                collapsedLines={2}
                className="max-w-2xl text-xs sm:text-sm leading-relaxed text-white/80"
              />
            )}

            <CollectionActions
              collectionId={artist.id}
              kind="artist"
              title={artist.name}
              subtitle={artist.subscribers || "Artist"}
              image={artist.thumbnail}
              href={`/artist/${encodeURIComponent(artist.id)}`}
              tracks={artist.topSongs}
              playLabel="Play Top Songs"
            />
          </div>
        </div>
      </section>

      <div className="w-full space-y-10 px-4 sm:px-6 lg:px-10 xl:px-14">
        {artist.topSongs.length > 0 && (
          <section className="space-y-3.5">
            <h2 className="text-base sm:text-xl md:text-2xl font-semibold tracking-tight text-[#f8fafc]">
              Top Songs
            </h2>
            <CollectionTrackList tracks={artist.topSongs.slice(0, 12)} />
          </section>
        )}

        <HomeCardRow
          title="Albums"
          subtitle={`Full studio releases by ${artist.name}.`}
          items={albumCards}
        />

        <HomeCardRow
          title="Singles & EPs"
          subtitle="Recent singles and extended plays."
          items={singleCards}
        />

        <HomeCardRow
          title="Music Videos"
          subtitle="Official music videos from this artist."
          items={videoCards}
        />

        <HomeCardRow
          title="Fans might also like"
          subtitle="Similar artists you can explore next."
          items={similarCards}
        />
      </div>
    </div>
  );
}
