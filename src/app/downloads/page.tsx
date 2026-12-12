import LibraryClient from "@/components/LibraryClient";

export const metadata = {
  title: "Offline Audio — Pluto",
  description: "Tracks saved offline on this device in Pluto.",
};

export default function DownloadsPage() {
  return <LibraryClient defaultTab="offline" />;
}
