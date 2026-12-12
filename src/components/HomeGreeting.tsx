"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, Heart, User as UserIcon } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";

function greetingForHour(hour: number) {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default function HomeGreeting() {
  const { user } = useAuth();
  // The time of day is only known in the browser, so set it after mount to
  // keep the server and client HTML identical.
  const [greeting, setGreeting] = useState("");

  useEffect(() => {
    setGreeting(greetingForHour(new Date().getHours()));
  }, []);

  const name =
    (user?.user_metadata?.full_name as string | undefined)?.split(" ")[0] ||
    (user?.user_metadata?.name as string | undefined)?.split(" ")[0] ||
    user?.email?.split("@")[0] ||
    "there";

  const avatarUrl =
    (user?.user_metadata?.avatar_url as string | undefined) ||
    (user?.user_metadata?.picture as string | undefined) ||
    null;

  return (
    <header className="flex items-start justify-between px-5 pt-3 sm:px-6 lg:px-10 xl:px-14">
      <div className="flex items-center gap-3">
        <Link
          href="/profile"
          aria-label="Your profile"
          className="h-11 w-11 shrink-0 overflow-hidden rounded-full ring-1 ring-white/15"
        >
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={name}
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center bg-[#24242a] text-white/70">
              <UserIcon className="h-5 w-5" strokeWidth={2} />
            </span>
          )}
        </Link>
        <div>
          <p className="min-h-[1.1rem] text-[13px] font-medium text-white/55">
            {greeting}
          </p>
          <h1 className="text-[26px] font-bold leading-tight tracking-tight text-white sm:text-[30px]">
            Hi, {name}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2 pt-1">
        <Link
          href="/search"
          aria-label="Search"
          className="mw-interactive flex h-10 w-10 items-center justify-center rounded-full bg-[#1b1b1f] text-white/85 ring-1 ring-white/[0.08] transition hover:bg-[#24242a] hover:text-white"
        >
          <Search className="h-[18px] w-[18px]" strokeWidth={2.1} />
        </Link>
        <Link
          href="/library"
          aria-label="Liked songs"
          className="mw-interactive flex h-10 w-10 items-center justify-center rounded-full bg-[#1b1b1f] text-white/85 ring-1 ring-white/[0.08] transition hover:bg-[#24242a] hover:text-white"
        >
          <Heart className="h-[18px] w-[18px]" strokeWidth={2.1} />
        </Link>
      </div>
    </header>
  );
}
