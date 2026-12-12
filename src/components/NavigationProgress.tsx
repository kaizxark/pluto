"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export default function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentKey = `${pathname}?${searchParams.toString()}`;
  const [navFromKey, setNavFromKey] = useState<string | null>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (
        !href ||
        href.startsWith("http") ||
        href.startsWith("#") ||
        anchor.target === "_blank" ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey
      ) {
        return;
      }
      const current = window.location.pathname + window.location.search;
      if (href !== current) {
        setNavFromKey(currentKey);
      }
    };

    document.addEventListener("click", handleClick, true);
    return () => document.removeEventListener("click", handleClick, true);
  }, [currentKey]);

  const navigating = navFromKey === currentKey;
  if (!navigating) return null;

  return (
    <div className="fixed left-0 right-0 top-0 z-[100] h-[3px] overflow-hidden bg-[#0d121d]">
      <div className="animate-nav-bar h-full w-2/3 rounded-full bg-gradient-to-r from-transparent via-[#38bdf8] to-transparent shadow-[0_0_12px_#38bdf8]" />
    </div>
  );
}
