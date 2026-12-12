import { notFound } from "next/navigation";
import { getTrackPlaySession } from "@/lib/music-api";
import ListenClient from "@/components/ListenClient";

export const dynamic = "force-dynamic";

export default async function ListenPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ title?: string; artist?: string; image?: string }>;
}) {
  const { id } = await params;
  const { title, artist, image } = await searchParams;
  const session = await getTrackPlaySession(decodeURIComponent(id), {
    title,
    artist,
    image,
  });

  if (!session) {
    notFound();
  }

  return <ListenClient key={session.track.id} initialSession={session} />;
}
