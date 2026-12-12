import HomeCardRow from "@/components/HomeCardRow";
import { getHomeSecondaryFeed } from "@/lib/music-api";

export default async function DeferredHomeRows() {
  const {
    globalHits,
    popHits,
    newAlbums,
    musicVideos,
    audiusDrops,
    topArtists,
  } = await getHomeSecondaryFeed();

  return (
    <>
      <HomeCardRow
        title="Global Top 100 Hits"
        subtitle="The biggest tracks streamed worldwide right now."
        items={globalHits}
      />
      <HomeCardRow
        title="Pop's Biggest Hits"
        subtitle="Chart-topping pop anthems and fresh rotations."
        items={popHits}
      />
      <HomeCardRow
        title="New Albums & Singles"
        subtitle="Latest full releases ready to stream end-to-end."
        items={newAlbums}
      />
      <HomeCardRow
        title="Trending Music Videos"
        subtitle="Official music videos in crisp theater playback."
        items={musicVideos}
      />
      <HomeCardRow
        title="Indie & Free Audio (Audius)"
        subtitle="Direct MP3 streams and offline-downloadable independent tracks."
        items={audiusDrops}
      />
      <HomeCardRow
        title="Top Artists on Pluto"
        subtitle="Explore discographies, top songs, and artist radios."
        items={topArtists}
      />
    </>
  );
}
