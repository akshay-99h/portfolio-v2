"use client";

import { useEffect } from "react";

export function LegacyWorldLink() {
  useEffect(() => {
    const { hash, search } = window.location;
    if (hash === "#arcade" || hash.startsWith("#world-")) {
      window.location.replace(`/world${search}${hash}`);
    }
  }, []);

  return null;
}
