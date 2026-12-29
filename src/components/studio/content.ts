/** Kept in the visitor's tab so the brief never appears in a URL. */
export const BRIEF_KEY = "akxost:brief";

export const NAV = [
  { href: "/#solutions", label: "Solutions" },
  { href: "/#work", label: "Work" },
  { href: "/#team", label: "Team" },
] as const;

export const PHASES = [
  {
    name: "Shape",
    title: "Decide what is worth building",
    text: "We question the idea with you until the first version is small, clear and worth paying for.",
    result: "A one-page plan you can act on",
  },
  {
    name: "Design",
    title: "See it before you pay to build it",
    text: "You get a prototype to put in front of customers while changing your mind is still cheap.",
    result: "A clickable prototype, tested with people",
  },
  {
    name: "Build",
    title: "Watch it start working",
    text: "You use the product as it takes shape. Security and testing happen along the way, not at the end.",
    result: "A working product your customers can trust",
  },
  {
    name: "Launch",
    title: "Put it in front of customers",
    text: "We take it to market with you: the message, the listing, the campaigns and the numbers that show what works.",
    result: "A launch you can measure",
  },
] as const;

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
