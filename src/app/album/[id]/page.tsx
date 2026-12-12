import Link from "next/link";
import { notFound } from "next/navigation";
import { Calendar, Disc3, Music2 } from "lucide-react";
import { getAlbumDetail } from "@/lib/music-api";
import CollectionActions from "@/components/CollectionActions";
import CollectionTrackList from "@/components/CollectionTrackList";
import ExpandableDescription from "@/components/ExpandableDescription";
import HomeCardRow from "@/components/HomeCardRow";
import type { MusicCardItem } from "@/lib/music-types";

export const revalidate = 1800;

export default async function AlbumPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const album = await getAlbumDetail(id);
  if (!album) {
    notFound();
  }

  const artistLabel = album.artists.map((a) => a.name).join(", ");
  const otherVersionCards: MusicCardItem[] = (album.otherVersions || []).map(
    (v) => ({
      id: v.id,
      kind: "album",
      title: v.title,
      subtitle: v.subtitle || artistLabel,
      image: v.thumbnail,
      href: `/album/${encodeURIComponent(v.id)}`,
      badge: "Release",
    })
  );

  return (
    <div className="mw-page-enter mw-stagger w-full space-y-8 sm:space-y-10 px-4 py-6 pb-28 sm:px-6 sm:py-8 lg:px-10 xl:px-14">
      <section className="apple-glass relative overflow-hidden rounded-3xl p-5 sm:p-8">
        {album.thumbnail && (
          <img
            src={album.thumbnail}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-20 blur-2xl"
          />
        )}
        <div className="relative z-10 flex flex-col items-center gap-6 text-center sm:flex-row sm:items-start sm:text-left">
          <div className="shrink-0">
            {album.thumbnail ? (
              <img
                src={album.thumbnail}
                alt={album.title}
                className="h-52 w-52 sm:h-64 sm:w-64 rounded-2xl object-cover shadow-2xl border border-white/15"
              />
            ) : (
              <div className="flex h-52 w-52 sm:h-64 sm:w-64 items-center justify-center rounded-2xl bg-white/[0.06]">
                <Disc3 className="h-14 w-14 text-white/30" />
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0 space-y-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs text-[#f8fafc]">
                <span className="apple-glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold">
                  <Disc3 className="h-3.5 w-3.5 text-[#d9f45f]" />
                  {album.type || "Album"}
                </span>
                {album.year && (
                  <span className="apple-glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1">
                    <Calendar className="h-3.5 w-3.5 text-[#d9f45f]" />
                    {album.year}
                  </span>
                )}
                <span className="apple-glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono">
                  <Music2 className="h-3.5 w-3.5 text-[#d9f45f]" />
                  {album.tracks.length}{" "}
                  {album.tracks.length === 1 ? "track" : "tracks"}
                </span>
              </div>

              <h1 className="pt-2 text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#f8fafc]">
                {album.title}
              </h1>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 text-sm font-semibold text-[#d9f45f]">
                {album.artists.map((artist, i) => (
                  <span key={`${artist.name}-${i}`}>
                    {i > 0 && <span className="mr-1.5 text-white/40">,</span>}
                    {artist.id ? (
                      <Link
                        href={`/artist/${encodeURIComponent(artist.id)}`}
                        className="hover:underline"
                      >
                        {artist.name}
                      </Link>
                    ) : (
                      <span>{artist.name}</span>
                    )}
                  </span>
                ))}
              </div>
            </div>

            {album.subtitle && (
              <p className="text-xs text-white/60">{album.subtitle}</p>
            )}

            {album.description && (
              <ExpandableDescription
                text={album.description}
                className="max-w-3xl text-left text-xs leading-relaxed text-[#f8fafc]/80 sm:text-sm"
              />
            )}

            <CollectionActions
              collectionId={album.id}
              kind="album"
              title={album.title}
              subtitle={artistLabel}
              image={album.thumbnail}
              href={`/album/${encodeURIComponent(album.id)}`}
              tracks={album.tracks}
              playLabel="Play Album"
            />
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-base sm:text-xl font-semibold tracking-tight text-[#f8fafc]">
          Tracklist
        </h2>
        <CollectionTrackList tracks={album.tracks} showCover={false} />
      </section>

      {otherVersionCards.length > 0 && (
        <HomeCardRow
          title="More Releases"
          subtitle="Related editions and albums."
          items={otherVersionCards}
        />
      )}
    </div>
  );
}
