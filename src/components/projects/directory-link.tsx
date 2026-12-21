"use client";

import Link from "next/link";
import { type ReactNode, useSyncExternalStore } from "react";
import {
  type DirectoryFilters,
  filterSuffix,
  readFilters,
} from "@/lib/data/directory-filters";

const changed = "akxost:directory-change";
function subscribe(listener: () => void) {
  window.addEventListener("popstate", listener);
  window.addEventListener(changed, listener);
  return () => {
    window.removeEventListener("popstate", listener);
    window.removeEventListener(changed, listener);
  };
}

// Render the entire unfiltered catalogue in static HTML. Read the address
// after hydration, including when a cached page is restored via Back.
export function useDirectoryFilters() {
  const search = useSyncExternalStore(
    subscribe,
    () => window.location.search,
    () => "",
  );
  return readFilters(search);
}

export function setDirectoryFilters(filters: DirectoryFilters) {
  const url = new URL(window.location.href);
  url.searchParams.delete("category");
  url.searchParams.delete("q");
  for (const [key, value] of new URLSearchParams(filterSuffix(filters))) {
    url.searchParams.set(key, value);
  }
  url.hash = "";
  window.history.replaceState(null, "", url);
  window.dispatchEvent(new Event(changed));
}

export function DirectoryLink({
  href,
  className,
  children,
  filteredLabel,
}: {
  href: string;
  className: string;
  children: ReactNode;
  filteredLabel?: ReactNode;
}) {
  const suffix = filterSuffix(useDirectoryFilters());
  return (
    <Link href={href + suffix} prefetch={false} className={className}>
      {suffix && filteredLabel ? filteredLabel : children}
    </Link>
  );
}
