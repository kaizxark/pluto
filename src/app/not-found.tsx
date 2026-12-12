import Link from "next/link";
import { Disc3 } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center space-y-5">
      <div className="apple-glass-pill flex h-16 w-16 items-center justify-center rounded-2xl text-[#d9f45f]">
        <Disc3 className="h-8 w-8" />
      </div>
      <div className="space-y-2">
        <h1 className="text-2xl font-bold text-[#f8fafc]">Track not found</h1>
        <p className="text-sm text-[#94a3b8]">
          That song, album, or artist link could not be loaded. Try searching Pluto&apos;s catalog.
        </p>
      </div>
      <div className="flex items-center gap-3">
        <Link href="/" className="hero-cta">
          Go Home
        </Link>
        <Link href="/search" className="hero-dl">
          Search Music
        </Link>
      </div>
    </div>
  );
}
