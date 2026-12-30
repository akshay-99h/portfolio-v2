/** Our three studios. Each site shows the same list, so visitors can move between them. */
export const STUDIOS = [
  {
    id: "akxost",
    label: "Products",
    name: "AKXOST",
    href: "/",
    text: "Products, from the idea to the first customers.",
  },
  {
    id: "makx",
    label: "Games",
    name: "MAKX Studio",
    href: "https://portfolio-zeta-pearl-40.vercel.app",
    text: "Games, 3D worlds and training simulations, on phones, computers and headsets.",
  },
  {
    id: "appsylo",
    label: "Apps",
    name: "Appsylo",
    href: "https://appsylo.com",
    text: "Mobile apps for iPhone and Android, from first sketch to the store.",
  },
] as const;

/** What each partner studio has made, for the solutions page. */
export const PARTNER_WORK = {
  makx: {
    image: "/studios/makx.jpg",
    alt: "Tap to Thaw, a puzzle of icy blocks on a plate between candles",
    projects: [
      ["Puzzle Drift", "https://puzzle-drift.akxost.com"],
      ["Tap to Thaw", "https://tap-to-thaw.akxost.com"],
      ["Chrono Explorers", "https://chrono.akxost.com"],
    ],
    all: "https://demos.akxost.com/#makx",
  },
  appsylo: {
    image: "/studios/appsylo.jpg",
    alt: "Verve open on a phone, helping someone start a conversation",
    projects: [
      ["Xpresseato", "https://www.xpresseato.com"],
      ["TaxHelpdesk", "https://taxhelpdesk.in"],
      ["Verve", "https://verve.akxost.com"],
    ],
    all: "https://demos.akxost.com/#appsylo",
  },
} as const;

/** Games and apps left this site. Their old pages open the project itself. */
export const MOVED: Record<string, string> = {
  akxost: "/world",
  "chrono-explorers": "https://chrono.akxost.com",
  "ice-climber-clicker": "https://ice-climber.akxost.com",
  xpresseato: "https://www.xpresseato.com",
  "routine-forge": "https://demos.akxost.com/routine-forge",
  ...Object.fromEntries(
    [
      "frost-runner",
      "tap-to-thaw",
      "snow-heist",
      "avalanche-defense",
      "blizzard-market",
      "puzzle-drift",
      "squad-rescue-relay",
      "carpool",
      "verve",
      "relume",
      "flair",
      "voxa",
    ].map((slug) => [slug, `https://${slug}.akxost.com`]),
  ),
};
