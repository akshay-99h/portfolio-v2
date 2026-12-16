"use client";

import dynamic from "next/dynamic";
import type { GameDemoSlug } from "@/lib/data/game-demos";

function LoadingGame() {
  return <output className="game-loading">Loading game…</output>;
}

const games = {
  "avalanche-defense": dynamic(() => import("./avalanche-defense/game"), {
    ssr: false,
    loading: LoadingGame,
  }),
  "blizzard-market": dynamic(() => import("./blizzard-market/game"), {
    ssr: false,
    loading: LoadingGame,
  }),
  "frost-runner": dynamic(() => import("./frost-runner/game"), {
    ssr: false,
    loading: LoadingGame,
  }),
  "ice-climber-clicker": dynamic(() => import("./ice-climber-clicker/game"), {
    ssr: false,
    loading: LoadingGame,
  }),
  "puzzle-drift": dynamic(() => import("./puzzle-drift/game"), {
    ssr: false,
    loading: LoadingGame,
  }),
  "snow-heist": dynamic(() => import("./snow-heist/game"), {
    ssr: false,
    loading: LoadingGame,
  }),
  "squad-rescue-relay": dynamic(() => import("./squad-rescue-relay/game"), {
    ssr: false,
    loading: LoadingGame,
  }),
  "tap-to-thaw": dynamic(() => import("./tap-to-thaw/game"), {
    ssr: false,
    loading: LoadingGame,
  }),
};

export function GamePlayer({ slug }: { slug: GameDemoSlug }) {
  const Game = games[slug];
  return <Game />;
}
