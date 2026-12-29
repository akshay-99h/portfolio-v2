/** Kept in the visitor's tab so the brief never appears in a URL. */
export const BRIEF_KEY = "akxost:brief";

export const NAV = [
  { href: "/#solutions", label: "Solutions" },
  { href: "/#work", label: "Work" },
  { href: "/#team", label: "Team" },
] as const;

/** The line on the landing page takes one shape for each chapter. */
export const STORY = [
  {
    name: "Idea",
    title: "It starts as a tangle",
    text: "Bring us the idea before it is tidy. We question it with you until it is small, clear and worth paying for.",
    result: "A one-page plan you can act on",
  },
  {
    name: "Product",
    title: "We give it a shape",
    text: "You get a prototype to put in front of customers while changing your mind is still cheap.",
    result: "A clickable prototype, tested with people",
  },
  {
    name: "Screens",
    title: "Then it starts working",
    text: "You use the product as we build it. Security and testing happen along the way, not at the end.",
    result: "A working product your customers can trust",
  },
  {
    name: "Purchase",
    title: "Someone pays for it",
    text: "We take it to market with you: the message, the listing, the campaigns and a checkout that stays out of the way.",
    result: "A launch you can measure, sale by sale",
  },
  {
    name: "Feedback",
    title: "They tell you what comes next",
    text: "We listen to what customers say and watch what they do. The next version starts there.",
    result: "A clear list of what to build next",
  },
] as const;

export const PHASES = ["Shape", "Design", "Build", "Launch"] as const;

export const SOLUTIONS = [
  {
    problem: "I have an idea, but no product.",
    answer:
      "We find the one thing customers need first, then design and build it. You start with something people can use and a clear list of what comes next.",
    gets: [
      "A plan for the first version",
      "A prototype to test with customers",
      "A working product, live",
    ],
    proof: {
      name: "Roamline",
      slug: "roamline",
      note: "turns your location history into a travel film.",
      image: "/work-previews/roamline-preview.jpg",
      alt: "Roamline previewing a year of travel on a map",
    },
  },
  {
    problem: "We launched and nobody came.",
    answer:
      "We work out who the product is for and why they should care. Then we take that message to them through your site, the app stores, content, ads and direct outreach.",
    gets: [
      "Positioning and a launch site",
      "App store listings that explain the product",
      "Campaigns and outreach, with the results reported",
    ],
    proof: {
      name: "Verve",
      slug: "verve",
      note: "lets visitors try the product before they sign up.",
      image: "/work-previews/verve-current.jpg",
      alt: "Verve's launch page with a prompt to try",
    },
  },
  {
    problem: "People sign up, then disappear.",
    answer:
      "We find the step where people leave, fix it, and check whether more of them come back.",
    gets: [
      "A clear view of where people drop off",
      "Tests on onboarding, pricing and messaging",
      "Reports you can read without an analyst",
    ],
    proof: {
      name: "CohortLab",
      slug: "cohortlab",
      note: "shows which customers come back, and when they stop.",
      image: "/work-previews/cohortlab-report-v2.jpg",
      alt: "CohortLab's retention report on sample data",
    },
  },
  {
    problem: "A big customer is asking about security.",
    answer:
      "We review who can see what, close the gaps, and gather the evidence your customer's team will ask for.",
    gets: [
      "A ranked list of risks in plain language",
      "Fixes for access, data and releases",
      "Evidence ready for security questionnaires",
    ],
    proof: {
      name: "DiffGuard",
      slug: "diffguard",
      note: "points reviewers to the riskiest changes first.",
      image: "/work-previews/diffguard-current.jpg",
      alt: "DiffGuard's home page: review the risky changes first",
    },
  },
  {
    problem: "My team runs on spreadsheets.",
    answer:
      "We turn the sheet everyone is afraid to touch into a shared tool, with checks that catch mistakes before they cost you.",
    gets: [
      "One place for the work, instead of five files",
      "Approvals and a history of who changed what",
      "Your existing data, moved across",
    ],
    proof: {
      name: "Catalog Cleaner",
      slug: "catalog-cleaner",
      note: "catches bad supplier rows before they reach a store.",
      image: "/work-previews/catalog-cleaner-review.jpg",
      alt: "Catalog Cleaner reviewing a sample supplier file",
    },
  },
] as const;

export const WORK = [
  {
    name: "Roamline",
    text: "Turns your location history into a travel film. Your files never leave your device.",
    href: "https://roamline.akxost.com/",
    image: "/work-previews/roamline-preview.jpg",
    alt: "Roamline playing back a sample trip",
  },
  {
    name: "Verve",
    text: "Helps people find the right words before they press send.",
    href: "https://verve.akxost.com/",
    image: "/work-previews/verve-current.jpg",
    alt: "Verve's home page",
  },
  {
    name: "Relume",
    text: "Prompts and small rituals for couples finding their way back to each other.",
    href: "https://relume.akxost.com/",
    image: "/work-previews/relume-current.jpg",
    alt: "A Relume prompt for couples",
  },
  {
    name: "Flair",
    text: "Conversation starters for new friends, new rooms and first speeches.",
    href: "https://flair.akxost.com/",
    image: "/work-previews/flair-current.jpg",
    alt: "Flair's collection of conversation starters",
  },
] as const;

/** Bars run from 0 to 4, one unit for each launch phase. */
export const TEAM = [
  {
    name: "Product design",
    owns: "How it looks, reads and feels to use",
    spans: [[0, 3]],
  },
  {
    name: "Engineering",
    owns: "The product itself, and keeping it running",
    spans: [[1, 4]],
  },
  {
    name: "Security",
    owns: "Who can see what, and proving it",
    spans: [[1.5, 4]],
  },
  {
    name: "Go-to-market",
    owns: "Positioning, content, ads and outreach",
    spans: [
      [0, 1],
      [2.5, 4],
    ],
  },
] as const;

export const ABOUT = {
  intro:
    "AKXOST is a product studio in New Delhi. We design, build, secure and launch products for founders.",
  sections: [
    {
      title: "What we have done",
      text: "We have shipped products for lifestyle brands, community platforms and company teams, along with several of our own.",
      points: [
        "Launched new products, and rescued fragile ones",
        "Replaced manual work with tools teams use every day",
        "Run the releases and fixed what only shows up after launch",
        "Stayed on to improve and simplify",
      ],
    },
    {
      title: "How we work with you",
      text: "We are the best fit when you want one team to take a product from idea to launch, and to keep improving it once customers arrive.",
      points: [
        "We agree on the smallest version worth paying for",
        "You try it early, while changes are still cheap",
        "We test and secure it as we build",
        "We take it to market and show you what works",
      ],
    },
  ],
} as const;
