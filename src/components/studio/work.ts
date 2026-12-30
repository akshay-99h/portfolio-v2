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
    title: "For people and communities",
    text: "Easier days, and better ways to gather.",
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
  "open-circuit",
  "big-buck-real-estates",
  "pressroom",
];
export const FEATURED_PRODUCTS = PRODUCTS.filter(({ slug }) =>
  FEATURED.includes(slug),
);
