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
    text: "Games, 3D worlds and training simulations. Play eleven of them in your browser.",
  },
  {
    id: "appsylo",
    label: "Apps",
    name: "Appsylo",
    href: "https://appsylo.com",
    text: "Mobile apps for iPhone and Android, from first sketch to the store.",
  },
] as const;

const [, makx, appsylo] = STUDIOS;

/** Work that now lives with the studio that makes it. */
export const MOVED: Record<string, string> = {
  akxost: `${makx.href}/projects/akxost-world`,
  "chrono-explorers": `${makx.href}/projects/chrono-explorers`,
  "ice-climber-clicker": `${makx.href}/projects/ice-climber`,
  ...Object.fromEntries(
    [
      "frost-runner",
      "tap-to-thaw",
      "snow-heist",
      "avalanche-defense",
      "blizzard-market",
      "puzzle-drift",
      "squad-rescue-relay",
    ].map((slug) => [slug, `${makx.href}/projects/${slug}`]),
  ),
  ...Object.fromEntries(
    ["xpresseato", "carpool", "verve", "relume", "flair", "voxa"].map(
      (slug) => [slug, `${appsylo.href}/portfolio`],
    ),
  ),
  "routine-forge": `${appsylo.href}/products`,
};
