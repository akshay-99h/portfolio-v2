export type PortfolioMode = "studio" | "security";

type PortfolioContent = {
  name: string;
  title: readonly [string, string];
  description: string;
  contact: string;
  capabilities: readonly (readonly [string, string])[];
  approach: string;
};

export const portfolioContent: Record<PortfolioMode, PortfolioContent> = {
  studio: {
    name: "Studio",
    title: ["Custom software,", "from idea to launch."],
    description:
      "I’m Akshay. I build web apps, mobile products and the systems behind them.",
    contact: "/contact",
    capabilities: [
      [
        "Web and mobile apps",
        "I design and build interfaces for the tasks people repeat every day, from booking a visit on a phone to reviewing a queue of orders on a desktop.",
      ],
      [
        "Backend systems",
        "I build APIs and background jobs that handle permissions, validate requests and recover from interruptions without repeating work.",
      ],
      [
        "Internal tools",
        "I turn spreadsheet and email workflows into shared tools for imports, approvals and reporting. Teams can trace a decision back to its source.",
      ],
      [
        "Deployment and support",
        "I set up preview environments, automated tests and release checks, then document how your team can ship and roll back changes.",
      ],
    ],
    approach:
      "We start with a walkthrough of your workflow. You get a working preview early, then we refine it together before launch.",
  },
  security: {
    name: "Security & Cloud",
    title: ["Cloud security,", "built into your stack."],
    description:
      "I help teams control access, protect sensitive data and prepare for audits.",
    contact: "/security/contact",
    capabilities: [
      [
        "Access controls",
        "I map who should be able to read or change each resource, then implement permissions in the application and its services.",
      ],
      [
        "Compliance workflows",
        "I build review and approval flows that capture the evidence, the decision and who made it. Exceptions stay visible for follow-up.",
      ],
      [
        "Data protection",
        "I trace sensitive data from collection to deletion, limit what gets stored and add controls for access and exports.",
      ],
      [
        "Cloud infrastructure",
        "I separate development and production, scope service permissions and prepare release checks and recovery steps for your team.",
      ],
    ],
    approach:
      "We trace how data moves through your systems, agree on priorities and test each change. I document the controls and how your team can verify them.",
  },
};
