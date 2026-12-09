export const CASE_STUDIES = [
  {
    slug: "catalog-cleaner",
    name: "Catalog Cleaner",
    screenshot: {
      src: "/work-previews/catalog-cleaner-review.jpg",
      alt: "Catalog Cleaner reviewing the results of a sample supplier import",
    },
    summary:
      "Map, validate, and review supplier spreadsheets before importing products into Shopify.",
    challenge:
      "Supplier sheets use different column names, group product variants differently, and can repeat SKUs. Merchants need to see those issues before an import touches the store.",
    decisions: [
      {
        title: "Separate mapping from validation",
        detail:
          "Infer likely column matches, let the merchant edit them, then flag invalid data and duplicate SKUs in the preview.",
      },
      {
        title: "Make every issue traceable",
        detail:
          "Keep the source row number in the issue report so a merchant can find and fix the entry in the original sheet.",
      },
      {
        title: "Scope stored imports by workspace",
        detail:
          "Resolve the workspace per request and apply it to job lookups and object-storage keys.",
      },
    ],
    artifact: {
      title: "Example: review a repeated SKU",
      caption: "Illustrative supplier data",
      steps: [
        { label: "Input", value: "Rows 24 and 25 both use SKU COAST-BLU-M." },
        {
          label: "Review",
          value:
            "Check whether the rows are duplicates or represent two variants.",
        },
        {
          label: "Handoff",
          value:
            "Fix the input, review the preview, and download the Shopify CSV.",
        },
      ],
    },
  },
  {
    slug: "roamline",
    name: "Roamline",
    screenshot: {
      src: "/work-previews/roamline-studio-2026.jpg",
      alt: "Roamline Studio playing a sample trip with the editing controls visible",
    },
    summary:
      "Turn location history into a travel film with an in-browser preview and video export.",
    challenge:
      "Travel data comes in several export formats. Turning raw points into a film requires reliable parsing, smooth camera motion, and a way to preview the exact result before encoding it.",
    decisions: [
      {
        title: "Process location files in the browser",
        detail:
          "Parse supported files in a web worker and normalize the points to one track format. The original files stay on the device.",
      },
      {
        title: "Share the renderer",
        detail:
          "Use the same camera and drawing code for preview and export so the planned camera motion carries through to the film.",
      },
      {
        title: "Apply privacy zones early",
        detail:
          "Strip points inside user-defined privacy zones before rendering or export.",
      },
    ],
    artifact: {
      title: "From track to film",
      caption: "Rendering pipeline",
      steps: [
        {
          label: "Ingest",
          value: "Normalize Timeline, GPX, or KML coordinates and timestamps.",
        },
        {
          label: "Preview",
          value:
            "Follow the route with the same animation and camera used by the exporter.",
        },
        {
          label: "Export",
          value: "Render frames into a video and save it to the local library.",
        },
      ],
    },
    href: "https://roamline.akxost.com",
  },
  {
    slug: "cohortlab",
    name: "CohortLab",
    screenshot: {
      src: "/work-previews/cohortlab-report-v2.jpg",
      alt: "CohortLab's sample retention report with the cohort grid and period controls",
    },
    summary:
      "Turn an events CSV into a retention and revenue report in the browser.",
    challenge:
      "Product teams need to see which groups return over time. The source events can have inconsistent headers, uneven activity and recent cohorts that have not had enough time to reach later periods.",
    decisions: [
      {
        title: "Put a sample report one click away",
        detail:
          "Start with sample events so a new visitor can inspect the report and the period controls before choosing a file.",
      },
      {
        title: "Keep file handling local",
        detail:
          "Parse, map and analyze events in the browser. The workflow requires no upload or account.",
      },
      {
        title: "Make the cohort definitions visible",
        detail:
          "Show the cohort periods, measures and input requirements next to the analysis so the numbers can be interpreted and shared with their context.",
      },
    ],
    artifact: {
      title: "From raw events to a report",
      caption: "Analysis workflow",
      steps: [
        {
          label: "Map fields",
          value:
            "Match the user and timestamp columns. Include a revenue column to analyze value over time.",
        },
        {
          label: "Read retention",
          value:
            "Use the grid to compare return rates for the groups that first appeared in each period.",
        },
        {
          label: "Take the result",
          value: "Export the computed report as JSON for further analysis.",
        },
      ],
    },
  },
  {
    slug: "diffguard",
    name: "DiffGuard",
    screenshot: {
      src: "/work-previews/diffguard-current.jpg",
      alt: "DiffGuard reviewing a sample set of changes in risk order",
    },
    summary:
      "Decide which files to review first, with a reason beside each score.",
    challenge:
      "Alphabetical file lists give the same visual weight to a documentation tweak and a change that affects a central service. Reviewers need a triage order they can inspect and challenge.",
    decisions: [
      {
        title: "Point to the evidence behind the score",
        detail:
          "Show signals like change size and dependency reach so the reviewer can judge each recommendation.",
      },
      {
        title: "Use the repository already on disk",
        detail:
          "Read local Git changes and produce a report without sending the source to a service.",
      },
      {
        title: "Make the sample inspectable",
        detail:
          "Offer path and risk order for the same sample and show the score breakdown next to every file.",
      },
    ],
    artifact: {
      title: "Review a change",
      caption: "Triage workflow",
      steps: [
        {
          label: "Compare",
          value: "Select a Git range and list the changed files.",
        },
        {
          label: "Inspect",
          value:
            "Read the highest-scoring files alongside the signals that put them first.",
        },
        {
          label: "Review",
          value:
            "Use the report to decide what to read closely and record the findings separately.",
        },
      ],
    },
    href: "https://diffguard.akxost.com/",
  },
  {
    slug: "tool-selector",
    name: "Tool Selector",
    screenshot: {
      src: "/work-previews/tool-selector-roadmap.png",
      alt: "A generated Tool Selector roadmap with stages and explained recommendations",
    },
    summary:
      "Turn a project brief and current stack into a staged delivery roadmap.",
    challenge:
      "A list of popular tools gives a team little help deciding which changes to make first. Recommendations need to account for what the team already uses and how much change the project can absorb.",
    decisions: [
      {
        title: "Start from a real brief",
        detail:
          "Collect project type, delivery preferences and existing tools before generating a roadmap.",
      },
      {
        title: "Group recommendations by stage",
        detail:
          "Place each suggestion in its delivery context and show why it applies when the reader opens it.",
      },
      {
        title: "Keep generated and sample outputs distinct",
        detail:
          "Show which inputs generated the roadmap and make the option to refine the brief easy to reach.",
      },
    ],
    artifact: {
      title: "Plan a stack change",
      caption: "Delivery workflow",
      steps: [
        {
          label: "Describe the work",
          value:
            "Pick the project type, define the delivery approach, and enter current tools.",
        },
        {
          label: "Review the recommendations",
          value:
            "Jump between stages and open individual recommendations to inspect their rationale.",
        },
        {
          label: "Save the roadmap",
          value:
            "Use a workspace to keep an agreed roadmap and its tool catalog snapshot.",
        },
      ],
    },
  },
  {
    slug: "shiftfair",
    name: "Shiftfair",
    screenshot: {
      src: "/work-previews/shiftfair.png",
      alt: "Shiftfair reviewing a two-week café rota with coverage and fairness controls",
    },
    summary:
      "Build staff rotas, inspect coverage, and see the reasoning behind individual assignments.",
    challenge:
      "A schedule can cover every shift and still distribute evenings or weekends unevenly. An operator needs to see both the weekly rota and the tradeoffs that produced it.",
    decisions: [
      {
        title: "Keep the same scheduler in both workflows",
        detail:
          "Use the existing Python engine for the browser planner and command-line report.",
      },
      {
        title: "Show explanations beside the shifts",
        detail:
          "Inspect the reasoning already produced by the scheduler without leaving the rota.",
      },
      {
        title: "Separate hours from unsocial shifts",
        detail:
          "Review workload by total hours or by evening and weekend assignments.",
      },
    ],
    artifact: {
      title: "Review the café rota",
      caption: "Sample planning run",
      steps: [
        {
          label: "Load",
          value: "Start with the café example or bring a rota JSON file.",
        },
        {
          label: "Check coverage",
          value:
            "Filter to open shifts and read an explanation when a position cannot be filled.",
        },
        {
          label: "Compare staff workload",
          value:
            "Switch between hours and weekend or evening assignments before sharing the report.",
        },
      ],
    },
  },
  {
    slug: "api-contract-desk",
    name: "API Contract Desk",
    screenshot: {
      src: "/work-previews/api-contract-desk-v2.jpg",
      alt: "A sample OpenAPI comparison in API Contract Desk",
    },
    summary:
      "Compare two OpenAPI 3 JSON specifications and review the changes before release.",
    challenge:
      "A source diff can hide client-facing changes behind formatting and unrelated metadata. Reviewers need to see which operations, request inputs, and documented responses changed.",
    decisions: [
      {
        title: "Compare the contract in the browser",
        detail:
          "Parse both JSON documents in memory without uploading a specification or calling the API it describes.",
      },
      {
        title: "Attach a reason to each classification",
        detail:
          "Show the path, operation and changed field beside the explanation of why a client may be affected.",
      },
      {
        title: "Expose the comparison limits",
        detail:
          "Present the supported rules and flag references that need manual review.",
      },
    ],
    artifact: {
      title: "Review a shipping API change",
      caption: "Sample specifications",
      steps: [
        {
          label: "Compare",
          value:
            "Load the sample or paste the shipped and proposed OpenAPI 3 documents.",
        },
        {
          label: "Triage",
          value:
            "Review the removed operation and the newly required warehouse parameter before the additive change.",
        },
        {
          label: "Decide",
          value:
            "Use the output as a review checklist and verify unsupported schema changes separately.",
        },
      ],
    },
  },
  {
    slug: "invoice-generator",
    name: "Invoice Generator",
    screenshot: {
      src: "/work-previews/invoice-generator.png",
      alt: "An invoice for a fictional client being edited beside the live A4 preview",
    },
    summary:
      "Draft invoices, review the paper layout, and keep track of outgoing documents locally.",
    challenge:
      "An invoice editor has to support quick daily data entry while keeping the customer-facing document legible. The saved workflow also needs a clear distinction between drafts, sent documents and outstanding payments.",
    decisions: [
      {
        title: "Keep the paper preview in reach",
        detail:
          "Pair the document fields with a live A4 rendering and zoom controls.",
      },
      {
        title: "Break the form into sections",
        detail:
          "Jump directly to services, currency or terms without losing track of the rest of the draft.",
      },
      {
        title: "Give the register a clear status filter",
        detail:
          "Use the register to find outgoing documents or switch to outstanding work.",
      },
    ],
    artifact: {
      title: "Prepare an invoice",
      caption: "Fictional demo records",
      steps: [
        {
          label: "Enter services",
          value: "Select a client and add item details in the document editor.",
        },
        {
          label: "Review the preview",
          value: "Check the rendering, currency and terms before export.",
        },
        {
          label: "Track the document",
          value: "Use the register to check sent and outstanding invoices.",
        },
      ],
    },
  },
  {
    slug: "reconcile-desk",
    name: "Reconcile Desk",
    screenshot: {
      src: "/work-previews/reconcile-desk.png",
      alt: "Two sample transaction ledgers and their mismatched and missing entries",
    },
    summary:
      "Compare two transaction CSVs and isolate the entries that need review.",
    challenge:
      "Reviewing exports row by row obscures missing transactions and makes duplicate identifiers easy to pair incorrectly. The comparison needs to show exactly which input rows account for a discrepancy.",
    decisions: [
      {
        title: "Join on a stable identifier",
        detail:
          "Compare both ledgers by transaction ID and flag identifiers that appear more than once as ambiguous.",
      },
      {
        title: "Compare exact minor units",
        detail:
          "Convert two-decimal amounts to integers before comparing so rounding in binary arithmetic cannot create mismatches.",
      },
      {
        title: "Keep the evidence with the result",
        detail:
          "Show source line numbers and let the reviewer filter to missing, mismatched or duplicated entries.",
      },
    ],
    artifact: {
      title: "Reconcile two exports",
      caption: "Sample ledgers",
      steps: [
        {
          label: "Load",
          value:
            "Paste two same-currency CSVs with transaction IDs and amounts or start with sample records.",
        },
        {
          label: "Filter",
          value: "Show missing records, amount differences, or duplicate IDs.",
        },
        {
          label: "Review",
          value:
            "Look up the indicated source rows before deciding how to handle a discrepancy.",
        },
      ],
    },
  },
  {
    slug: "big-buck-real-estates",
    name: "Big Buck",
    screenshot: {
      src: "/work-previews/big-buck-desk-v2.jpg",
      alt: "Big Buck’s broker inbox showing the enquiry queue and editable next steps",
    },
    summary:
      "Give brokers a focused follow-up queue and a mobile companion for logging activity.",
    challenge:
      "A broker can have several enquiries needing attention at once. An operational view has to make the next action clear on a desktop or a phone and confirm what was scheduled after each update.",
    decisions: [
      {
        title: "Order the queue by urgency",
        detail:
          "Show why an enquiry needs attention and keep its contact history and actions close.",
      },
      {
        title: "Adapt the layout to the screen",
        detail:
          "Use list and detail panes on the desktop and a focused detail view on a handset.",
      },
      {
        title: "Confirm the change",
        detail:
          "After a call is logged or an enquiry snoozed, confirm the follow-up date and advance the queue.",
      },
    ],
    artifact: {
      title: "Run the follow-up queue",
      caption: "Synthetic broker demo",
      steps: [
        {
          label: "Select an enquiry",
          value: "Review the lead’s priority and recent contact history.",
        },
        {
          label: "Log an action",
          value: "Record the contact or schedule a later follow-up.",
        },
        {
          label: "Continue",
          value: "Check the confirmation and move to the next enquiry.",
        },
      ],
    },
  },

  {
    slug: "comqui",
    name: "Comqui",
    screenshot: {
      src: "/work-previews/comqui-stock-desk-v2.jpg",
      alt: "The Comqui sample desk showing stock, a basket and reservation history",
    },
    summary:
      "Reserve an inventory basket and keep the same receipt when a client retries.",
    challenge:
      "A connection can drop after a store accepts a reservation. Retrying is safe only if the same request cannot decrement inventory twice and an unavailable item cannot leave a partially reserved basket.",
    decisions: [
      {
        title: "Reserve the basket in one transaction",
        detail:
          "Check availability and update every line together. A rejected line rolls back the full change.",
      },
      {
        title: "Calculate the total from catalog prices",
        detail: "Store and calculate amounts in integer paise on the server.",
      },
      {
        title: "Make the retry visible",
        detail:
          "The local desk returns the original receipt when the same basket is sent with the same request key.",
      },
    ],
    artifact: {
      title: "Check a reservation after a retry",
      caption: "Local sample catalog",
      steps: [
        {
          label: "Assemble",
          value: "Add products from the stock list or fill the sample basket.",
        },
        {
          label: "Reserve",
          value:
            "The sample inventory is updated and a receipt appears in the desk.",
        },
        {
          label: "Retry",
          value:
            "The existing receipt is returned and stock stays at its reserved quantity.",
        },
      ],
    },
  },
] as const;
