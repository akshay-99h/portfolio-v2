/** Kept in the visitor's tab so the brief never appears in a URL. */
export const BRIEF_KEY = "akxost:brief";

export const NAV = [
  { href: "/solutions", label: "Solutions" },
  { href: "/work", label: "Work" },
  { href: "/team", label: "Team" },
] as const;

/** Drawings swap sides with the text, starting on the right. */
export function drawingSide(index: number) {
  return index % 2 ? "left" : "right";
}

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
    name: "Growth",
    title: "You see what is working",
    text: "One dashboard shows who is buying, where they came from and whether they come back. We put the next week of effort there.",
    result: "Live numbers instead of guesswork",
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
      href: "https://roamline.akxost.com/",
      note: "turns your location history into a travel film.",
      image: "/work/roamline.jpg",
      alt: "Roamline's home page, with a glowing travel route across a globe at night",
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
      name: "Big Buck",
      href: "https://bigbuck.akxost.com/",
      note: "lets buyers search first, and follows up every enquiry.",
      image: "/work/big-buck.jpg",
      alt: "Big Buck's home page, with a property search over a Bengaluru street",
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
      href: "https://cohortlab.akxost.com/",
      note: "shows which customers come back, and when they stop.",
      image: "/work/cohortlab.jpg",
      alt: "CohortLab's home page beside a chart of returning customers",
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
      href: "https://diffguard.akxost.com/",
      note: "points reviewers to the riskiest changes first.",
      image: "/work/diffguard.jpg",
      alt: "DiffGuard's home page, with the riskiest file shown largest",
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
      name: "Shiftfair",
      href: "https://shiftfair.akxost.com/",
      note: "builds a fair staff rota and explains every choice.",
      image: "/work/shiftfair.jpg",
      alt: "Shiftfair's home page beside a colourful two-week rota",
    },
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

export const SOLUTION_AREAS = [
  {
    title: "Launch a new product",
    text: "Go from an idea to something people can use and pay for. We start with the smallest version that proves it.",
    gets: [
      "Web apps, customer portals and dashboards",
      "Apps for iPhone and Android",
      "Prototypes you can test before you commit",
      "Design that everyone can use",
    ],
    shape: "screens",
    proof: ["roamline", "tokenmax"],
  },
  {
    title: "Run your business in one place",
    text: "Replace the spreadsheets, the copying and the chasing with a system your team trusts.",
    gets: [
      "Online stores tied to your stock and orders",
      "Payments, CRM, ERP, WhatsApp and Tally, connected",
      "Dashboards that answer the Monday questions",
      "Old software brought up to date",
    ],
    shape: "dashboard",
    proof: ["big-buck-real-estates", "shiftfair"],
  },
  {
    title: "Put AI to useful work",
    text: "Hand over the repetitive work, and keep a person in charge of the decisions that matter.",
    gets: [
      "Assistants that answer from your own documents",
      "Help for customers with routine questions",
      "Workflows that move work along on their own",
      "Clean data your reports can rely on",
    ],
    shape: "spark",
    proof: ["pressroom", "cohortlab"],
  },
  {
    title: "Build a game or a 3D world",
    text: "Make something people play, explore or train in, on a phone, a computer or a headset.",
    gets: [
      "Games for mobile, PC and the web",
      "Multiplayer, leaderboards and live updates",
      "Training simulations for medical, industrial and safety teams",
      "Product configurators and building walkthroughs",
    ],
    shape: "gamepad",
    proof: [],
    studio: "makx",
  },
  {
    title: "Stay secure and online",
    text: "Find the weak spots before a customer does, and know who to call when something breaks.",
    gets: [
      "Security audits and testing",
      "Preparation for ISO 27001, SOC 2, GDPR and DPDP",
      "Cloud moves, backups and lower hosting bills",
      "Monitoring, incident response and regular upkeep",
    ],
    shape: "shield",
    proof: ["diffguard"],
  },
  {
    title: "Win customers and keep them",
    text: "Get found, explain the product well, and learn which efforts bring people back.",
    gets: [
      "Landing pages that turn visitors into sign-ups",
      "Search, analytics and email set up properly",
      "Guides, videos and sample apps for developer products",
      "Hackathons, workshops and communities",
    ],
    shape: "growth",
    proof: ["open-circuit", "garima-setu"],
  },
] as const;

export const EXPERTISE = [
  [
    "Product and design",
    "Interface design, design systems, product specs and accessibility audits",
  ],
  [
    "Web and mobile",
    "Custom apps, portals, online stores, sites you can edit yourself, and links to the tools you already use",
  ],
  [
    "Games and 3D",
    "Unity games, multiplayer, live game care, training simulations, and AR and VR",
  ],
  [
    "AI and data",
    "Assistants and agents, document search, workflow automation, dashboards and data warehouses",
  ],
  [
    "Cloud and reliability",
    "Cloud moves, automated releases, monitoring, load testing and incident response",
  ],
  [
    "Security and compliance",
    "Security audits and VAPT, cloud hardening, and ISO 27001, SOC 2, GDPR and DPDP readiness",
  ],
  [
    "Growth",
    "Search, analytics, landing pages, campaigns and email that reaches the inbox",
  ],
  [
    "Developer relations",
    "Docs, tutorials, sample apps, workshops, hackathons and ambassador programs",
  ],
  [
    "Technical leadership",
    "Fractional CTO, architecture reviews, code audits, due diligence and vendor selection",
  ],
] as const;

export const ENGAGEMENTS = [
  ["Fixed price", "One agreed scope and one price. Good for a first version."],
  [
    "Monthly retainer",
    "The same team every month. Good once customers are using it.",
  ],
  [
    "Join your team",
    "Our specialists work alongside yours. Good for filling a gap.",
  ],
  ["Hourly or daily", "Pay for the time you use. Good for reviews and advice."],
  ["By results", "Part of the fee depends on a result we agree first."],
] as const;
