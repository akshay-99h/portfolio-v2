/** Products shown on the landing and work pages. The colour fills the tile
    behind each picture, and `dark` says when it needs light text. */
export type Product = {
  slug: string;
  name: string;
  text: string;
  href: string;
  image: string;
  alt: string;
  color: string;
  dark?: boolean;
};

export const WORK_GROUPS: {
  title: string;
  text: string;
  products: Product[];
}[] = [
  {
    title: "For everyday life",
    text: "Small moments, made easier.",
    products: [
      {
        slug: "roamline",
        name: "Roamline",
        text: "Turns your location history into a travel film. Your files never leave your device.",
        href: "https://roamline.akxost.com/",
        image: "/work/roamline.jpg",
        alt: "Roamline's home page, with a glowing travel route across a globe at night",
        color: "#cdd4ff",
      },
      {
        slug: "verve",
        name: "Verve",
        text: "Better words for the moment before you press send.",
        href: "https://verve.akxost.com/",
        image: "/work/verve.jpg",
        alt: "Verve's home page, with a suggested first message ready to send",
        color: "#ffd3c8",
      },
      {
        slug: "relume",
        name: "Relume",
        text: "Prompts and small rituals for couples finding their way back.",
        href: "https://relume.akxost.com/",
        image: "/work/relume.jpg",
        alt: "Relume's home page, with a line for couples where two circles meet",
        color: "#fbdcc2",
      },
      {
        slug: "flair",
        name: "Flair",
        text: "Openers for new friends, new rooms and first speeches.",
        href: "https://flair.akxost.com/",
        image: "/work/flair.jpg",
        alt: "Flair's home page, with conversation starters on a stack of name badges",
        color: "#cfd8ff",
      },
      {
        slug: "voxa",
        name: "Voxa",
        text: "Profiles and captions that sound like you on a good day.",
        href: "https://voxa.akxost.com/",
        image: "/work/voxa.jpg",
        alt: "Voxa's home page, with a caption under each holiday photo",
        color: "#bfe6da",
      },
    ],
  },
  {
    title: "To play, learn and gather",
    text: "Worlds to explore and places to meet.",
    products: [
      {
        slug: "chrono-explorers",
        name: "Chrono Explorers",
        text: "Children repair broken worlds by solving puzzles that adjust as they play.",
        href: "https://chrono.akxost.com/",
        image: "/work/chrono-explorers.jpg",
        alt: "The Chrono Explorers home page, with a broken bridge on a floating island",
        color: "#ffe19a",
      },
      {
        slug: "akxost",
        name: "AKXOST World",
        text: "A 3D city in your browser. Drive it, walk it, or fly to the next island.",
        href: "/world",
        image: "/work/akxost-world.jpg",
        alt: "A white sports car outside the garage in AKXOST World",
        color: "#17323a",
        dark: true,
      },
      {
        slug: "open-circuit",
        name: "Open Circuit",
        text: "Runs a hackathon from the first application to the prize announcement.",
        href: "https://demos.akxost.com/open-circuit",
        image: "/work/open-circuit.jpg",
        alt: "Open Circuit's page for a sample weekend hackathon",
        color: "#c9f24a",
      },
      {
        slug: "garima-setu",
        name: "Garima Setu",
        text: "Helps domestic workers find training, verification and fair work.",
        href: "https://www.garimasetu.org/",
        image: "/work/garima-setu.jpg",
        alt: "The Garima Setu Foundation's home page",
        color: "#ffd3b0",
      },
    ],
  },
  {
    title: "For teams at work",
    text: "Less chasing, clearer decisions.",
    products: [
      {
        slug: "big-buck-real-estates",
        name: "Big Buck",
        text: "Helps small property brokers follow up every enquiry without hiring.",
        href: "https://bigbuck.akxost.com/",
        image: "/work/big-buck.jpg",
        alt: "Big Buck's home page, with a property search over a Bengaluru street",
        color: "#dfe3b4",
      },
      {
        slug: "cohortlab",
        name: "CohortLab",
        text: "Shows which customers come back, and when they stop.",
        href: "https://cohortlab.akxost.com/",
        image: "/work/cohortlab.jpg",
        alt: "CohortLab's home page beside a chart of returning customers",
        color: "#e0dbff",
      },
      {
        slug: "pressroom",
        name: "Pressroom",
        text: "Turns a pile of sources into a newsletter draft worth editing.",
        href: "https://pressroom.akxost.com/",
        image: "/work/pressroom.jpg",
        alt: "Pressroom's home page, with chosen stories turning into a newsletter",
        color: "#fff0a0",
      },
      {
        slug: "shiftfair",
        name: "Shiftfair",
        text: "Builds a fair staff rota and explains every choice.",
        href: "https://shiftfair.akxost.com/",
        image: "/work/shiftfair.jpg",
        alt: "Shiftfair's home page beside a colourful two-week rota",
        color: "#d6efbf",
      },
      {
        slug: "tokenmax",
        name: "Tokenmax",
        text: "Shows what your AI agents did today, and what it cost.",
        href: "https://tokenmax.akxost.com/",
        image: "/work/tokenmax.jpg",
        alt: "Tokenmax's home page beside a printed receipt for one session",
        color: "#d9d3f6",
      },
      {
        slug: "diffguard",
        name: "DiffGuard",
        text: "Points reviewers to the riskiest changes first.",
        href: "https://diffguard.akxost.com/",
        image: "/work/diffguard.jpg",
        alt: "DiffGuard's home page, with the riskiest file shown largest",
        color: "#ffdcae",
      },
    ],
  },
];

export const PRODUCTS = WORK_GROUPS.flatMap(({ products }) => products);

export function product(slug: string) {
  return PRODUCTS.find((entry) => entry.slug === slug);
}

const FEATURED = [
  "roamline",
  "chrono-explorers",
  "big-buck-real-estates",
  "verve",
];
export const FEATURED_PRODUCTS = PRODUCTS.filter(({ slug }) =>
  FEATURED.includes(slug),
);
