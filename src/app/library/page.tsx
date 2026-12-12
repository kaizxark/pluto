import LibraryClient from "@/components/LibraryClient";

export const metadata = {
  title: "Library — Pluto",
  description: "Your liked songs, custom playlists, saved releases, and offline audio.",
};

export default function LibraryPage() {
  return <LibraryClient defaultTab="liked" />;
}
