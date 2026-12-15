export type PortfolioMode = "studio" | "security";
export type CapabilityKind =
  | "applications"
  | "backend"
  | "data"
  | "delivery"
  | "access"
  | "compliance"
  | "privacy"
  | "cloud";

type Capability = {
  kind: CapabilityKind;
  label: string;
  headline: string;
  description: string;
  flow: readonly [string, string, string];
  focus: readonly [string, string, string];
};

type PortfolioContent = {
  name: string;
  title: readonly [string, string];
  description: string;
  contact: string;
  capabilities: readonly Capability[];
  approachTitle: string;
  steps: readonly (readonly [string, string])[];
  invitation: string;
};

export const portfolioContent: Record<PortfolioMode, PortfolioContent> = {
  studio: {
    name: "Studio",
    title: ["Software for", "the work you do."],
    description:
      "I build web and mobile applications, internal tools, and backend systems for teams that need their software to fit the way they work.",
    contact: "/contact",
    capabilities: [
      {
        kind: "applications",
        label: "Applications",
        headline: "Make the hard part feel simple.",
        description:
          "Web, mobile, and desktop interfaces designed around the task, with responsive layouts and states that tell people what happened.",
        flow: ["Interface", "Application", "Feedback"],
        focus: ["Responsive UI", "Accessible controls", "Clear error states"],
      },
      {
        kind: "backend",
        label: "Backend systems",
        headline: "Keep the logic in the right place.",
        description:
          "APIs and background workflows with explicit validation, clear ownership, and predictable behavior when a request is retried.",
        flow: ["Request", "Service", "Storage"],
        focus: ["Typed contracts", "Input validation", "Retry behavior"],
      },
      {
        kind: "data",
        label: "Data workflows",
        headline: "Follow the data back to its source.",
        description:
          "Imports, reporting, and internal tools that make it clear where a value came from, what changed, and what needs a human decision.",
        flow: ["Source", "Validation", "Review"],
        focus: ["Import validation", "Traceable results", "Review steps"],
      },
      {
        kind: "delivery",
        label: "Delivery",
        headline: "Make release day predictable.",
        description:
          "Preview environments, focused tests, and repeatable releases so teams can make changes with a clear path to recovery.",
        flow: ["Change", "Preview", "Release"],
        focus: ["CI checks", "Preview environments", "Rollback planning"],
      },
    ],
    approachTitle: "From a clear brief to a working system.",
    steps: [
      [
        "Understand the workflow",
        "Find the steps that cost time, ask where mistakes happen, and agree on what would make the job easier.",
      ],
      [
        "Build the critical path",
        "Develop the smallest complete workflow first, including errors, permissions, and the cases people run into under pressure.",
      ],
      [
        "Release and hand over",
        "Review a working preview together, ship through a repeatable release process, and document how to operate it.",
      ],
    ],
    invitation: "What are you building?",
  },
  security: {
    name: "Security & Cloud",
    title: ["Protect what matters.", "Operate with confidence."],
    description:
      "I help teams design defensible access controls, handle sensitive data carefully, and build cloud systems they can review and operate.",
    contact: "/security/contact",
    capabilities: [
      {
        kind: "access",
        label: "Security",
        headline: "Make access boundaries explicit.",
        description:
          "Map who can act on each resource and keep authorization checks close to the data and operations they protect.",
        flow: ["Identity", "Authorization", "Resource"],
        focus: ["Workspace isolation", "Least privilege", "Server-side checks"],
      },
      {
        kind: "compliance",
        label: "Compliance workflows",
        headline: "Keep a record people can review.",
        description:
          "Design approval and reconciliation workflows around traceable inputs, decisions, and outcomes.",
        flow: ["Evidence", "Review", "Decision"],
        focus: ["Approval paths", "Evidence records", "Exception handling"],
      },
      {
        kind: "privacy",
        label: "Data safety",
        headline: "Give sensitive data a clear path.",
        description:
          "Decide which data to collect, where it is processed, and who can retain or export it at each step.",
        flow: ["Collection", "Processing", "Retention"],
        focus: ["Data minimization", "Private storage", "Controlled exports"],
      },
      {
        kind: "cloud",
        label: "Cloud",
        headline: "Make infrastructure maintainable.",
        description:
          "Separate preview and production, give services the access they need, and plan how a release can be checked and rolled back.",
        flow: ["Preview", "Verification", "Production"],
        focus: [
          "Environment isolation",
          "Service permissions",
          "Release checks",
        ],
      },
    ],
    approachTitle: "Controls your team can explain and operate.",
    steps: [
      [
        "Map what matters",
        "Identify sensitive data, the systems that touch it, and who is responsible for each boundary.",
      ],
      [
        "Build in the controls",
        "Add access checks, traceable review steps, and clear failure behavior where the system makes a decision.",
      ],
      [
        "Verify the handover",
        "Document how to review a change, check a deployment, and recover when the expected workflow breaks.",
      ],
    ],
    invitation: "What do you need to secure or deploy?",
  },
};
