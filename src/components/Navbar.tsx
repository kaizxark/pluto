"use client";

import Link from "next/link";
import { Search, Heart, User as UserIcon } from "lucide-react";
import PlutoLogo from "@/components/PlutoLogo";
import { useAuth } from "@/components/AuthProvider";

export default function Navbar() {
  const { user, loading } = useAuth();

  const avatarUrl =
    (user?.user_metadata?.avatar_url as string | undefined) ||
    (user?.user_metadata?.picture as string | undefined) ||
    null;

  return (
    <nav className="sticky top-0 z-50 flex w-full items-center justify-between gap-3 bg-[#08080a]/85 px-4 py-2.5 backdrop-blur-xl sm:px-6 lg:px-10 xl:px-14">
      <Link
        href="/"
        aria-label="Pluto home"
        className="flex h-9 items-center gap-2 shrink-0 group"
      >
        <PlutoLogo className="h-7 w-7 sm:h-8 sm:w-8 shrink-0 transition-transform duration-200 group-hover:scale-105" />
        <span className="inline-flex items-baseline text-[19px] font-bold leading-none tracking-tight whitespace-nowrap select-none sm:text-[22px]">
          <span className="text-white">Plu</span>
          <span className="text-[#d9f45f]">to</span>
        </span>
      </Link>

      <div className="hidden items-center gap-2 shrink-0 md:flex">
        <Link
          href="/search"
          aria-label="Search"
          className="mw-interactive flex h-9 w-9 items-center justify-center rounded-full bg-[#1b1b1f] text-white/80 ring-1 ring-white/[0.08] transition hover:bg-[#24242a] hover:text-white"
        >
          <Search className="h-4 w-4" strokeWidth={2.1} />
        </Link>
        <Link
          href="/library"
          aria-label="Your library"
          className="mw-interactive flex h-9 w-9 items-center justify-center rounded-full bg-[#1b1b1f] text-white/80 ring-1 ring-white/[0.08] transition hover:bg-[#24242a] hover:text-white"
        >
          <Heart className="h-4 w-4" strokeWidth={2.1} />
        </Link>

        {loading ? (
          <span className="h-9 w-9 animate-pulse rounded-full bg-white/[0.08]" />
        ) : (
          <Link
            href={user ? "/profile" : "/library"}
            aria-label={user ? "Your profile" : "Open library"}
            className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-[#1b1b1f] text-white ring-1 ring-white/[0.08] transition hover:bg-[#24242a]"
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt="Profile"
                className="h-full w-full object-cover"
              />
            ) : (
              <UserIcon className="h-4 w-4" strokeWidth={2.1} />
            )}
          </Link>
        )}
      </div>
    </nav>
  );
}
