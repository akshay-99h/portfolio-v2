export const GAME_DEMOS = {
  "avalanche-defense": "Avalanche Defense",
  "blizzard-market": "Blizzard Market",
  "frost-runner": "Frost Runner",
  "ice-climber-clicker": "Ice Climber Clicker",
  "puzzle-drift": "Puzzle Drift",
  "snow-heist": "Snow Heist",
  "squad-rescue-relay": "Squad Rescue Relay",
  "tap-to-thaw": "Tap-to-Thaw",
} as const;

export type GameDemoSlug = keyof typeof GAME_DEMOS;

export function isGameDemo(slug: string): slug is GameDemoSlug {
  return Object.hasOwn(GAME_DEMOS, slug);
}
