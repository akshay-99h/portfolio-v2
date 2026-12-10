import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GamePlayer } from "@/components/game-demos/game-player";
import { GAME_DEMOS, isGameDemo } from "@/lib/data/game-demos";

import "@/components/game-demos/avalanche-defense/game.css";
import "@/components/game-demos/blizzard-market/game.css";
import "@/components/game-demos/frost-runner/game.css";
import "@/components/game-demos/ice-climber-clicker/game.css";
import "@/components/game-demos/puzzle-drift/game.css";
import "@/components/game-demos/snow-heist/game.css";
import "@/components/game-demos/squad-rescue-relay/game.css";
import "@/components/game-demos/tap-to-thaw/game.css";
import "./player.css";

type GamePageProps = { params: Promise<{ game: string }> };

export function generateStaticParams() {
  return Object.keys(GAME_DEMOS).map((game) => ({ game }));
}

export async function generateMetadata({
  params,
}: GamePageProps): Promise<Metadata> {
  const { game } = await params;
  return {
    title: isGameDemo(game) ? `Play ${GAME_DEMOS[game]}` : "Game demo",
    robots: { index: false, follow: true },
  };
}

export default async function GamePage({ params }: GamePageProps) {
  const { game } = await params;
  if (!isGameDemo(game)) notFound();

  return (
    <div
      data-game-demo={game}
      data-lenis-prevent
      className="dark game-demo-player"
    >
      <GamePlayer slug={game} />
    </div>
  );
}
