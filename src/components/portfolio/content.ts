type PortfolioContent = {
  heroImage: string;
  title: readonly [string, string];
  description: string;
  contact: string;
  capabilities: readonly (readonly [string, string])[];
  approach: string;
};

export const portfolioContent: PortfolioContent = {
  heroImage: "/portfolio-media/software-workbench.webp",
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
};
