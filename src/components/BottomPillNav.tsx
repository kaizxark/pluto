"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Home, Library, Search, User } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";

export default function BottomPillNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useAuth();

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        router.push("/search");
      } else if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        router.push("/search");
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [router]);

  const avatarUrl =
    (user?.user_metadata?.avatar_url as string | undefined) ||
    (user?.user_metadata?.picture as string | undefined) ||
    null;

  const userInitial = (
    (user?.user_metadata?.full_name as string | undefined) ||
    (user?.user_metadata?.name as string | undefined) ||
    user?.email ||
    ""
  )
    .trim()
    .charAt(0)
    .toUpperCase();

  const isHome = pathname === "/";
  const isSearch = pathname.startsWith("/search");
  const isLibrary =
    pathname.startsWith("/library") || pathname.startsWith("/downloads");
  const isProfile =
    pathname.startsWith("/profile") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/signup");
  const isListenPage = pathname.startsWith("/listen/");

  const items = [
    { href: "/", label: "Home", active: isHome, icon: Home },
    { href: "/search", label: "Search", active: isSearch, icon: Search },
    { href: "/library", label: "My Music", active: isLibrary, icon: Library },
    { href: "/profile", label: "Profile", active: isProfile, icon: User },
  ];

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-[max(0.9rem,env(safe-area-inset-bottom))] z-50 flex justify-center px-4 transition-opacity duration-300 sm:bottom-5 ${
        isListenPage
          ? "opacity-80 hover:opacity-100 focus-within:opacity-100"
          : "opacity-100"
      }`}
    >
      <nav
        aria-label="Primary bottom navigation"
        className="pointer-events-auto grid w-full max-w-[340px] grid-cols-4 items-center gap-1 rounded-full bg-[#141417]/95 p-1.5 ring-1 ring-white/[0.08] shadow-[0_18px_40px_-16px_rgba(0,0,0,0.95)] backdrop-blur-xl"
      >
        {items.map((item) => {
          const Icon = item.icon;
          const isProfileItem = item.href === "/profile";
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.label}
              aria-current={item.active ? "page" : undefined}
              className={`group flex h-11 items-center justify-center rounded-full transition-transform duration-150 active:scale-[0.94] ${
                item.active
                  ? "bg-[#d9f45f] text-[#0b0b0c]"
                  : "text-white/55 hover:text-white"
              }`}
            >
              {isProfileItem && (avatarUrl || userInitial) ? (
                <span
                  className={`flex h-[21px] w-[21px] items-center justify-center overflow-hidden rounded-full text-[11px] font-bold ${
                    item.active
                      ? "bg-[#0b0b0c] text-[#d9f45f]"
                      : "bg-white/15 text-white/85"
                  }`}
                >
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    userInitial
                  )}
                </span>
              ) : (
                <Icon
                  className="h-[19px] w-[19px]"
                  strokeWidth={item.active ? 2.4 : 1.9}
                />
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
