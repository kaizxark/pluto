import { Suspense } from "react";
import { searchMusic } from "@/lib/music-api";
import type { SearchFilter } from "@/lib/music-types";
import SearchExperienceClient from "@/components/SearchExperienceClient";

export const dynamic = "force-dynamic";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; genre?: string; filter?: string }>;
}) {
  const { q = "", genre = "", filter = "all" } = await searchParams;
  const query = q.trim();
  const activeGenre = genre.trim();
  const activeFilter = (
    ["all", "songs", "videos", "albums", "artists", "playlists", "audius"].includes(
      filter
    )
      ? filter
      : "all"
  ) as SearchFilter;

  let data;
  try {
    data = await searchMusic({
      q: query,
      genre: activeGenre,
      filter: activeFilter,
    });
  } catch {
    data = { items: [], topResult: null, continuation: null, hasMore: false };
  }

  return (
    <Suspense fallback={null}>
      <SearchExperienceClient
        initialQuery={activeGenre ? "" : query}
        initialGenre={activeGenre}
        initialFilter={activeFilter}
        initialData={data}
      />
    </Suspense>
  );
}
