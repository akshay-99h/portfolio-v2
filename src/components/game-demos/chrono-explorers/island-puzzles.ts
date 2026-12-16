import { createRng } from "./random";

function clampLevel(level: number) {
  return Math.min(5, Math.max(1, Math.round(level)));
}

export const PICTURE_SYMBOLS = [
  "sun",
  "leaf",
  "flower",
  "drop",
  "moon",
  "berry",
  "star",
] as const;
export type PictureSymbol = (typeof PICTURE_SYMBOLS)[number];

const patternRules = [
  { motif: [0, 1], missing: 1, choices: 2 },
  { motif: [0, 0, 1], missing: 1, choices: 3 },
  { motif: [0, 1, 2], missing: 2, choices: 3 },
  { motif: [0, 1, 2, 1], missing: 2, choices: 4 },
  { motif: [0, 1, 2, 3, 1], missing: 3, choices: 5 },
];

export function generateGardenPattern(level: number, seed?: number) {
  const rng = createRng(seed);
  const rule = patternRules[clampLevel(level) - 1];
  const options = rng.shuffle(PICTURE_SYMBOLS).slice(0, rule.choices);
  const motif = rule.motif.map((index) => options[index]);
  const clue = [...motif, ...motif, motif[0]];
  return {
    seed: rng.seed,
    clue,
    solution: Array.from(
      { length: rule.missing },
      (_, offset) => motif[(clue.length + offset) % motif.length],
    ),
    options: rng.shuffle(options),
  };
}

export function generateLanternDeck(level: number, seed?: number) {
  const rng = createRng(seed);
  const pairs = clampLevel(level) + 2;
  const symbols = rng.shuffle(PICTURE_SYMBOLS).slice(0, pairs);
  return {
    seed: rng.seed,
    pairs: symbols.length,
    cards: rng.shuffle([...symbols, ...symbols]),
  };
}
