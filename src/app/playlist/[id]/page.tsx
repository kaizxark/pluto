import { notFound } from "next/navigation";
import { ListMusic, Music2 } from "lucide-react";
import { getPlaylistDetail } from "@/lib/music-api";
import CollectionActions from "@/components/CollectionActions";
import CollectionTrackList from "@/components/CollectionTrackList";
import ExpandableDescription from "@/components/ExpandableDescription";
import LocalPlaylistView from "@/components/LocalPlaylistView";

export const revalidate = 1200;

export default async function PlaylistPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const decoded = decodeURIComponent(id);

  if (decoded.startsWith("local-")) {
    return <LocalPlaylistView id={decoded} />;
  }

  const playlist = await getPlaylistDetail(decoded);
  if (!playlist) {
    notFound();
  }

  return (
    <div className="mw-page-enter mw-stagger w-full space-y-8 sm:space-y-10 px-4 py-6 pb-28 sm:px-6 sm:py-8 lg:px-10 xl:px-14">
      <section className="apple-glass relative overflow-hidden rounded-3xl p-5 sm:p-8">
        {playlist.thumbnail && (
          <img
            src={playlist.thumbnail}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-20 blur-2xl"
          />
        )}
        <div className="relative z-10 flex flex-col items-center gap-6 text-center sm:flex-row sm:items-start sm:text-left">
          <div className="shrink-0">
            {playlist.thumbnail ? (
              <img
                src={playlist.thumbnail}
                alt={playlist.title}
                className="h-52 w-52 sm:h-64 sm:w-64 rounded-2xl object-cover shadow-2xl border border-white/15"
              />
            ) : (
              <div className="flex h-52 w-52 sm:h-64 sm:w-64 items-center justify-center rounded-2xl bg-white/[0.06]">
                <ListMusic className="h-14 w-14 text-white/30" />
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0 space-y-4">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs text-[#f8fafc]">
              <span className="apple-glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold">
                <ListMusic className="h-3.5 w-3.5 text-[#d9f45f]" />
                Playlist
              </span>
              <span className="apple-glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono">
                <Music2 className="h-3.5 w-3.5 text-[#d9f45f]" />
                {playlist.tracks.length}{" "}
                {playlist.tracks.length === 1 ? "track" : "tracks"}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#f8fafc]">
              {playlist.title}
            </h1>

            {playlist.subtitle && (
              <p className="text-xs sm:text-sm text-[#94a3b8]">
                {playlist.subtitle}
              </p>
            )}

            {playlist.description && (
              <ExpandableDescription
                text={playlist.description}
                className="max-w-3xl text-left text-xs leading-relaxed text-[#f8fafc]/80 sm:text-sm"
              />
            )}

            <CollectionActions
              collectionId={playlist.id}
              kind="playlist"
              title={playlist.title}
              subtitle={playlist.subtitle || `${playlist.tracks.length} tracks`}
              image={playlist.thumbnail}
              href={`/playlist/${encodeURIComponent(playlist.id)}`}
              tracks={playlist.tracks}
              playLabel="Play Playlist"
            />
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-base sm:text-xl font-semibold tracking-tight text-[#f8fafc]">
          Tracks
        </h2>
        <CollectionTrackList tracks={playlist.tracks} />
      </section>
    </div>
  );
}
