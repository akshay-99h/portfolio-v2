type Walkthrough = {
  challenge: string;
  decisions: readonly [
    readonly [title: string, detail: string],
    readonly [title: string, detail: string],
  ];
  title: string;
  setup: string;
  choices: readonly [
    readonly [action: string, result: string],
    readonly [action: string, result: string],
  ];
};

export const PROJECT_WALKTHROUGHS = {
  akxost: {
    challenge:
      "A client should be able to assess the work and reach the developer quickly. Visitors who want to explore should also have a reason to stay and see how the portfolio was built.",
    decisions: [
      [
        "Let visitors choose game mode",
        "Scrolling follows the driver into the car, then moves past project screenshots on monitors in the city.",
      ],
      [
        "Keep navigation available during play",
        "Give Work and Contact persistent links while offering a free-drive mode with keyboard and touch controls.",
      ],
    ],
    title: "Take the wheel in AKXOST World",
    setup:
      "Scroll inside the scene to follow the driver. At the end, take the wheel or head to the airport for a flight.",
    choices: [
      [
        "Follow the guided tour",
        "Scroll to board the car and follow the route past five stages of software delivery.",
      ],
      [
        "Explore freely",
        "Choose Explore freely, then steer with WASD or the touch joystick. Open the map to find project stops.",
      ],
    ],
  },
  "open-circuit": {
    challenge:
      "Organizers of an in-person hackathon in New Delhi need to know who can attend, who has a team, and which ideas are ready to judge. Participants need a single place to see the next deadline.",
    decisions: [
      [
        "Separate admission from team formation",
        "Review registrations before opening team and submission workflows to approved participants.",
      ],
      [
        "Keep event state visible",
        "Give each stage a timetable, then bring judging, prize announcements, and the moderated event wall into the same portal.",
      ],
    ],
    title: "Move an application toward judging",
    setup:
      "Open the sample event and try the organizer and participant workflows.",
    choices: [
      [
        "Review an application",
        "Approve a sample applicant from the organizer queue, then find the approved entry.",
      ],
      [
        "Form a team and submit an idea",
        "Name a team, choose a track, and see how the idea is surfaced to organizers.",
      ],
    ],
  },
  "employee-attendance": {
    challenge:
      "Attendance staff need to associate a check-in with the right employee and review exceptions without mixing enrollment photos into payroll or time records.",
    decisions: [
      [
        "Enroll from four angles",
        "Capture four photos of the same person from different angles. The Django face-matching design uses ML to compare a new scan against the enrolled reference set.",
      ],
      [
        "Keep identity and time records separate",
        "A match links the check-in to an employee profile in the ERP. Attendance staff can review the linked record, while an uncertain match goes to review before any time entry is created.",
      ],
    ],
    title: "Enroll, check in, and review",
    setup:
      "Use four fictional enrollment samples, run a sample scan, and see when the ERP records an attendance entry.",
    choices: [
      [
        "Scan the enrolled employee",
        "The synthetic scan links to the sample employee and produces a check-in row.",
      ],
      [
        "Scan an unknown person",
        "The synthetic scan goes to review and leaves the attendance register untouched.",
      ],
    ],
  },
  "god-of-photon": {
    challenge:
      "A developer inspecting an orchestration scaffold needs to know where a run is in its lifecycle and which tools and memory layers the runtime recognizes.",
    decisions: [
      [
        "Expose stages in the inspector",
        "Report the current orchestration stage and registered roles in the same local snapshot.",
      ],
      [
        "Surface configuration as data",
        "Let developers inspect the configured tool registry and memory layers while the execution loop remains a scaffold.",
      ],
    ],
    title: "Inspect a runtime snapshot",
    setup:
      "Replay a sample cycle. Step through the roles, inspect the memory layers and check the registered tool.",
    choices: [
      [
        "Inspect the active stage",
        "Reflection is the active stage in this snapshot. The stage indicator describes where the scaffold is in its planned lifecycle.",
      ],
      [
        "Inspect registered tools",
        "The tool and memory sections show what is configured for the runtime. This sample runs without invoking tools.",
      ],
    ],
  },
  carpool: {
    challenge:
      "Residents coordinating rides in a group chat have to reconstruct departure times, open seats, and whether a driver accepted their request.",
    decisions: [
      [
        "Give rides a consistent shape",
        "Display route, departure time, and capacity together for one-off and recurring trips.",
      ],
      [
        "Track requests explicitly",
        "Keep requesting a seat distinct from driver acceptance so each rider can check the current status.",
      ],
    ],
    title: "Find a ride from PG2",
    setup:
      "Request a seat, then switch to the driver view to approve it. All rides and passengers are fictional.",
    choices: [
      [
        "Compare departures",
        "Look at timing, route, and open seats before choosing a ride.",
      ],
      [
        "Check a seat request",
        "Approve or decline a request as the driver. Return to the rider view to see the new status or release your seat.",
      ],
    ],
  },
  "link-awesome": {
    challenge:
      "A creator needs to share a few important links and see how their order and theme read on a phone before sharing the page.",
    decisions: [
      [
        "Keep the phone preview beside the editor",
        "Render the profile from the same link order and theme the creator is editing.",
      ],
      [
        "Keep the draft usable locally",
        "Preserve the editable lineup in browser storage so a refresh keeps the draft.",
      ],
    ],
    title: "Set up a creator profile",
    setup:
      "Add a link, change the order and try a theme. Select a link in the preview to inspect its address without leaving this page.",
    choices: [
      [
        "Put the portfolio first",
        "Move Portfolio to the top and select it in the preview to see which address a visitor would open.",
      ],
      [
        "Put enquiries first",
        "Move Contact to the top and save the draft in this browser. Reset the demo to clear the saved board.",
      ],
    ],
  },
  "raksha-ai": {
    challenge:
      "A person with a government-service question may know what they need but lack the official vocabulary and documentation list.",
    decisions: [
      [
        "Make the next step concrete",
        "Turn a question into a short preparation checklist that can be reviewed before applying.",
      ],
      [
        "Keep source checks visible",
        "Give each walkthrough a point to verify the responsible department and the current requirements through official sources.",
      ],
    ],
    title: "Prepare for a sample service enquiry",
    setup:
      "Choose a fictional request and work through the steps to prepare a question for the issuing office.",
    choices: [
      [
        "Prepare the enquiry",
        "Note the record type, the correction needed, and which office originally issued it. Bring that context to the official enquiry channel.",
      ],
      [
        "Check the source",
        "Find the issuing department’s current instructions before collecting documents. Requirements can vary by record and jurisdiction.",
      ],
    ],
  },
  vastutva: {
    challenge:
      "A compass reading and a floor plan are hard to compare when north and the plan's orientation are shown in different views.",
    decisions: [
      [
        "Anchor directions to the plan",
        "Rotate the direction overlay relative to the floor plan and keep the compass visible at the same time.",
      ],
      [
        "Give the reader control of detail",
        "Switch among 8, 16, and 32 zones while preserving the plan and its orientation.",
      ],
    ],
    title: "Align a floor plan with north",
    setup:
      "Rotate north or change the number of zones to see where the entrance falls.",
    choices: [
      [
        "Show 8 zones",
        "The entrance sits within a broad sector. This view makes the main directional landmarks easy to read.",
      ],
      [
        "Show 32 zones",
        "The same entrance falls in a narrower sector. Its position and the reference north stay fixed.",
      ],
    ],
  },
  "budget-2025": {
    challenge:
      "A monthly budget and a loan schedule ask different questions. The user needs actual spending, category limits, and repayments to stay legible in one workspace.",
    decisions: [
      [
        "Show spending against category limits",
        "Use the transaction report to explain which entries contribute to each month's total.",
      ],
      [
        "Track a loan on its own schedule",
        "Keep payments attached to the loan and provide an export of transaction records for review.",
      ],
    ],
    title: "Review an April budget",
    setup:
      "This sample has a ₹5,000 grocery limit, ₹3,600 already spent, and a separate loan payment.",
    choices: [
      [
        "Add an ₹850 grocery expense",
        "Groceries rise to ₹4,450 and the category has ₹550 left for April.",
      ],
      [
        "Review the loan payment",
        "The payment is visible on the loan schedule. The sample grocery category remains at ₹3,600.",
      ],
    ],
  },
  roamline: {
    challenge:
      "A timeline of location points needs to become a coherent travel film.",
    decisions: [
      [
        "Preview the export",
        "Share camera and drawing code between preview and rendering.",
      ],
      [
        "Use an offline sample",
        "Make the editing workflow possible before a user imports any location history.",
      ],
    ],
    title: "Play the 2026 sample trip",
    setup:
      "Play a five-stop journey, jump to a city or follow the route. The sample runs on an offline map.",
    choices: [
      [
        "Scrub the timeline",
        "Move between two points in the trip and watch the camera track the route.",
      ],
      [
        "Preview the film",
        "Choose a speed and export the trip. Browsers without video recording can save the current frame.",
      ],
    ],
  },
  diffguard: {
    challenge:
      "A reviewer needs a useful starting point when a change touches several parts of a codebase.",
    decisions: [
      [
        "Rank using review signals",
        "Put higher-risk changed files near the top.",
      ],
      [
        "Explain the ranking",
        "Show the reasons behind the score so a reviewer can establish their own priorities.",
      ],
    ],
    title: "Triage a sample change",
    setup:
      "Use DiffGuard’s scoring model to see how the size of a change and a nearby test affect review priority.",
    choices: [
      [
        "Inspect the permission check",
        "Review this file first and compare the new condition against the existing access rule and the test.",
      ],
      [
        "Inspect the README",
        "This change is a lower review priority. Revisit its description after checking how the permission logic behaves.",
      ],
    ],
  },
  cohortlab: {
    challenge:
      "Overall totals hide whether new groups of users keep coming back.",
    decisions: [
      [
        "Use a shared start event",
        "Group users by the week of their first observed activity.",
      ],
      [
        "Show eligible denominators",
        "Keep unavailable later weeks separate from measured zero retention.",
      ],
    ],
    title: "Read a weekly retention report",
    setup:
      "Compare return rates and revenue across six groups. You can also open a local events CSV and download the report.",
    choices: [
      [
        "Read Week 1 retention",
        "15 of 25 people returned, so Week 1 retention is 60%.",
      ],
      [
        "Inspect a week still in progress",
        "A group that has yet to reach Week 2 has no Week 2 value. Wait for the observation window before comparing it.",
      ],
    ],
  },
  "tool-selector": {
    challenge:
      "Teams need a supported delivery stack that reflects constraints in the brief.",
    decisions: [
      [
        "Collect constraints first",
        "Ground recommendations in budget, team, and delivery requirements.",
      ],
      [
        "Explain the result",
        "Show rules and rationale next to the proposed tools.",
      ],
    ],
    title: "Compare two delivery briefs",
    setup:
      "Pick hosting, team language and search requirements to change the example stack for a product directory.",
    choices: [
      [
        "Prioritize a fast managed rollout",
        "Review the option with a managed database and hosting so the team has fewer services to operate.",
      ],
      [
        "Require existing infrastructure",
        "Review deploy targets, data portability, and the team's supported runtime before choosing a stack.",
      ],
    ],
  },
  "big-buck-real-estates": {
    challenge:
      "Renters need to narrow a property search. Brokers need to act on the enquiries that come out of it.",
    decisions: [
      [
        "Favor useful search filters",
        "Show area, budget, and home type before asking for contact.",
      ],
      [
        "Give brokers their own workspace",
        "Track enquiries and follow-up dates independently from the public listings.",
      ],
    ],
    title: "Follow a property enquiry",
    setup:
      "Shortlist Bengaluru rentals, open the shortlist in the broker desk and schedule a sample callback.",
    choices: [
      [
        "Shortlist a matching property",
        "Filter by neighbourhood and budget, then compare the shortlisted listing’s rent and room count.",
      ],
      [
        "Review the broker’s follow-up",
        "The practice enquiry is ready for a broker to confirm availability and propose a viewing time.",
      ],
    ],
  },
  shiftfair: {
    challenge:
      "Covering every shift can still leave the same people with the hardest rota.",
    decisions: [
      [
        "Treat coverage explicitly",
        "Report shifts that fail staffing constraints.",
      ],
      [
        "Show the distribution",
        "Make workload visible so a manager can review uneven schedules.",
      ],
    ],
    title: "Balance a café rota",
    setup:
      "Toggle who can work on Tuesday. This five-day example balances closing shifts first, then total hours.",
    choices: [
      [
        "Inspect Tuesday coverage",
        "Check that available staff cover each slot before evaluating the rest of the rota.",
      ],
      [
        "Compare closing assignments",
        "Review closing counts for available staff and check where the constraints concentrated the workload.",
      ],
    ],
  },
  "akxost-os": {
    challenge:
      "Desktop users want assistance in context with their files and a clear point to review what could change.",
    decisions: [
      [
        "Put review next to the editor",
        "Show proposed actions alongside the relevant file in Monaco, with an approval step before execution.",
      ],
      [
        "Make the provider configurable",
        "Route through CLIProxyAPI when configured and keep local model access available as an optional provider.",
      ],
    ],
    title: "Review a proposed file edit",
    setup:
      "Edit the proposed line and approve or reject it. The README lives only in this sample.",
    choices: [
      [
        "Review the proposed change",
        "Inspect the changed line and the stated file before deciding whether to approve the edit.",
      ],
      [
        "Leave the change pending",
        "The example remains in review and the sample file contents stay unchanged.",
      ],
    ],
  },
  comqui: {
    challenge:
      "Limited stock has to remain consistent when more than one buyer requests it and when a browser retries.",
    decisions: [
      [
        "Reserve atomically",
        "Either reserve all quantities in the basket or leave inventory unchanged.",
      ],
      [
        "Key retried requests",
        "Give duplicate requests a stable reservation result.",
      ],
    ],
    title: "Retry a basket reservation",
    setup: "The sample basket requests the final two units of an item.",
    choices: [
      [
        "Reserve the two units",
        "The sample reservation holds two units and available stock drops to zero.",
      ],
      [
        "Retry with the same request ID",
        "After the first reservation the retry returns the original result. Available stock remains zero.",
      ],
    ],
  },
  "api-contract-desk": {
    challenge:
      "API consumers need to know which spec changes require a code change.",
    decisions: [
      [
        "Compare contract structure",
        "Match operations and schema fields between two OpenAPI documents.",
      ],
      [
        "Explain compatibility signals",
        "Show the affected path and change for each finding.",
      ],
    ],
    title: "Review a shipment API update",
    setup:
      "Compare the two shipment specs. Find the new warehouse requirement, the removed label endpoint and the added tracking route.",
    choices: [
      [
        "Inspect the new parameter",
        "The warehouse query parameter is now required. Existing list requests need to supply it.",
      ],
      [
        "Inspect the removed operation",
        "Clients that still call the removed operation need a migration before the update ships.",
      ],
    ],
  },
  "interview-dojo": {
    challenge:
      "A candidate needs specific feedback they can turn into a practice habit, even during short offline sessions.",
    decisions: [
      [
        "Tie feedback to an answer",
        "Use an explicit rubric and show the evidence in the attempt that earned credit.",
      ],
      [
        "Support short drills and review",
        "Provide timed practice and let learners return to previous questions for focused review.",
      ],
    ],
    title: "Practice a concurrency explanation",
    setup:
      "Answer three questions about two workers updating the same counter. Review your answers at the end.",
    choices: [
      [
        "Explain atomicity",
        "Sample feedback: identifying the read-modify-write race and naming an atomic increment addresses the core criterion.",
      ],
      [
        "Describe only the happy path",
        "Sample feedback: add what happens when the reads overlap and explain how the update rule prevents a lost increment.",
      ],
    ],
  },
  "invoice-generator": {
    challenge:
      "Preparing invoices repeatedly is slow if editing, paging, and document history live in different places.",
    decisions: [
      ["Preview the same document", "Show the A4 layout next to the fields."],
      [
        "Keep access to past invoices",
        "Track draft and sent documents in the local workspace.",
      ],
    ],
    title: "Prepare a sample invoice",
    setup:
      "Edit the services for Ridge Works, check the A4 preview, then follow the invoice from draft to payment.",
    choices: [
      [
        "Check the draft preview",
        "The sample line subtotal is ₹6,000. Review the client details and due date before saving.",
      ],
      [
        "Add a second line item",
        "A ₹1,000 line brings the sample subtotal to ₹7,000. Confirm how it fits on the page.",
      ],
    ],
  },
  "reconcile-desk": {
    challenge:
      "Comparing two exports by eye misses both unmatched rows and duplicates.",
    decisions: [
      [
        "Match on explicit IDs",
        "Link entries by transaction ID so missing entries are distinguishable from changed amounts.",
      ],
      [
        "Keep ambiguous rows visible",
        "Flag repeated IDs so they can be reviewed separately.",
      ],
    ],
    title: "Review a payout mismatch",
    setup:
      "Compare the two CSVs and filter the results. Look for the difference on T-1042 and the duplicate entries for T-1045.",
    choices: [
      [
        "Review transaction T-1042",
        "It matches by ID and differs by 5.00. Compare the original records to resolve the amount.",
      ],
      [
        "Review transaction T-1045",
        "It has a duplicate ID. Resolve the repeated entry before treating it as a one-to-one match.",
      ],
    ],
  },
  patchbay: {
    challenge:
      "When image edits run in sequence, a downstream failure can be hard to trace back to the step that caused it.",
    decisions: [
      [
        "Show dependency edges",
        "Make the order from input through generation and transformation visible in the canvas.",
      ],
      [
        "Keep outputs inspectable",
        "Expose step status and intermediate previews so a user can compare the inputs and outputs of a change.",
      ],
    ],
    title: "Review an image workflow",
    setup:
      "Recolour the jar and compare the result with the source. Run the next step to render a larger version.",
    choices: [
      [
        "Inspect the generation output",
        "Compare it with the source first. The composed image is easier to evaluate before checking resolution.",
      ],
      [
        "Inspect the upscale output",
        "Compare the two completed outputs and check whether edges and small details survived the pass.",
      ],
    ],
  },
  "supplier-catalog-cleaner": {
    challenge:
      "Supplier sheets vary in shape and can repeat product identifiers.",
    decisions: [
      ["Preview mappings", "Review which columns become product fields."],
      ["Block bad rows", "Flag invalid entries with their source row numbers."],
    ],
    title: "Resolve a duplicate SKU",
    setup:
      "Two sample rows map to SKU COAST-BLU-M and the importer flags them for review.",
    choices: [
      [
        "Keep both rows as written",
        "The duplicated SKU remains blocked. The export preview identifies the affected source rows.",
      ],
      [
        "Correct the second SKU",
        "With distinct verified SKUs, both sample variants can proceed to export.",
      ],
    ],
  },
  "chrono-explorers": {
    challenge:
      "Practice games should be easy for children to find and replay while still making each activity's goal clear.",
    decisions: [
      [
        "Give each game a place on the island",
        "Use buildings and landmarks as destinations for number, word, pattern, spatial, and memory games.",
      ],
      [
        "Keep progress legible across visits",
        "Record completed activities so families can review what was practiced and children can return to a favorite.",
      ],
    ],
    title: "Play two puzzles from Chrono Explorers",
    setup:
      "Finish a repeating pattern or find the matching lanterns. Both puzzles use the same generators as the game.",
    choices: [
      [
        "Play Pattern Garden: leaf, flower, leaf, ? ",
        "Flower completes the alternating pattern. The next round can extend it without changing the rules.",
      ],
      [
        "Play Lantern Pairs: match the star",
        "The star lantern belongs with the other star. Revealing matching symbols leaves that pair complete.",
      ],
    ],
  },
  barwise: {
    challenge:
      "A final simulated return can hide when losses happen and how much trading costs affect a run.",
    decisions: [
      [
        "Keep the run assumptions visible",
        "Show the parameters and costs next to the report.",
      ],
      [
        "Preserve the equity sequence",
        "Let readers inspect session-by-session results and see where a drawdown happened.",
      ],
    ],
    title: "Read a simulated backtest",
    setup:
      "Start at 100 and follow six simulated sessions. Adjust the cost to compare gross and net values.",
    choices: [
      [
        "Inspect the equity sequence",
        "The report shows a seven-point drop below the starting value before the later recovery.",
      ],
      [
        "Inspect the run assumptions",
        "Check how the simulation accounts for trading costs before comparing it with another run.",
      ],
    ],
  },
  pressroom: {
    challenge:
      "An editor needs to narrow a feed into a coherent issue and review the final content before sending.",
    decisions: [
      [
        "Explain the inbox ranking",
        "Show the score and rationale with each story so editors can apply their judgment.",
      ],
      [
        "Separate editing from sending",
        "Review the issue and render its HTML before making an explicit send decision.",
      ],
    ],
    title: "Build a sample newsletter issue",
    setup:
      "Filter three stories by score, add them in reading order and preview the newsletter.",
    choices: [
      [
        "Add the release to the draft",
        "The sample story appears in the draft with its source attached for editorial review.",
      ],
      [
        "Preview the issue",
        "Read the rendered order and links before moving on to a test send in the full app.",
      ],
    ],
  },
  tokenmax: {
    challenge:
      "A developer investigating a jump in token usage needs a way to compare sessions without digging through transcripts.",
    decisions: [
      [
        "Build the feed from usage records",
        "Present session-level usage totals from sample or locally collected data.",
      ],
      [
        "Make comparisons easy to scan",
        "Keep timing and token totals together so unusually large sessions are easy to find.",
      ],
    ],
    title: "Find a high-usage session",
    setup: "Two sample development sessions used 18,000 and 47,000 tokens.",
    choices: [
      [
        "Open the 47,000-token session",
        "It used 29,000 more tokens than the smaller session. Use its date and recorded totals to identify it for review.",
      ],
      [
        "Compare both session totals",
        "Together the two sample sessions account for 65,000 tokens. Their transcript contents stay outside the usage comparison.",
      ],
    ],
  },
  "ai-friendliness-benchmark": {
    challenge:
      "A baseline codebase score alone cannot show whether a sampled repair actually changed a finding or how much effort it took.",
    decisions: [
      [
        "Record the baseline by directory",
        "Preserve each category of findings so a later report can compare like with like.",
      ],
      [
        "Verify against a repeated scan",
        "Report sampled issues as verified fixes only when the follow-up result supports it, alongside usage and runtime.",
      ],
    ],
    title: "Read a repair verification",
    setup:
      "Filter four findings by directory and compare the original report with the repeat scan.",
    choices: [
      [
        "Inspect the repair result",
        "Two findings count as verified fixes. The remaining findings stay visible for follow-up.",
      ],
      [
        "Inspect the run cost",
        "Compare the measured time and token usage with the verified fixes before choosing another sample to revisit.",
      ],
    ],
  },
  "routine-forge": {
    challenge:
      "A practice routine has to survive calendar interruptions and days when there is less time than planned.",
    decisions: [
      [
        "Use the available time as input",
        "Build a practice session around a time budget, with a deterministic planning option.",
      ],
      [
        "Work with macOS scheduling",
        "Use EventKit and Shortcuts where enabled, and keep routine data in SwiftData.",
      ],
    ],
    title: "Plan practice on a busy day",
    setup:
      "Pick a topic, set a time budget and tick off each task. A longer session adds a second exercise and a review.",
    choices: [
      [
        "Use the 25-minute window",
        "The sample schedules a focused 20-minute exercise and five minutes of notes.",
      ],
      [
        "Plan a 60-minute day",
        "The longer sample adds time for a second exercise and a review alongside the initial practice block.",
      ],
    ],
  },
  verve: {
    challenge:
      "Conversation prompts are easy to browse once and hard to find again when someone wants to return to a favorite.",
    decisions: [
      [
        "Organize around browsing",
        "Put prompts in a browsable library with collection context.",
      ],
      [
        "Support repeat use",
        "Keep saved prompts in collections across the web and mobile experience.",
      ],
    ],
    title: "Build a collection of prompts",
    setup:
      "Choose a collection or search for a topic. Save your favorites and bring them together in a short deck.",
    choices: [
      [
        "Browse a collection",
        "Open a collection and see which prompts fit a conversation you have in mind.",
      ],
      [
        "Revisit a favorite",
        "Save a prompt and open the saved view to find it again.",
      ],
    ],
  },
  voxa: {
    challenge:
      "Someone writing a profile or caption needs to find language suited to the occasion quickly.",
    decisions: [
      [
        "Use searchable content",
        "Let people narrow the library through keywords and filters.",
      ],
      [
        "Keep each result usable",
        "Show prompt text in the result so people can judge it before choosing.",
      ],
    ],
    title: "Find a profile prompt or caption",
    setup:
      "Filter by purpose, then edit a caption or profile line and save your version.",
    choices: [
      [
        "Search for a topic",
        "Compare the wording in a few results for your search term.",
      ],
      [
        "Use a filter",
        "Narrow the results to a prompt or caption category and pick an example that fits.",
      ],
    ],
  },
  relume: {
    challenge:
      "Couples looking for a conversation starter want to pick an appropriate topic without scrolling a long list together.",
    decisions: [
      [
        "Choose a topic first",
        "Group questions by conversation topic so readers can signal what they feel like discussing.",
      ],
      [
        "Give the prompt space",
        "Focus the Spark view on one question at a time.",
      ],
    ],
    title: "Start a conversation in Spark",
    setup:
      "Pick a topic and take turns with one question at a time. Save the ones you’d like to revisit.",
    choices: [
      [
        "Choose a topic",
        "Use a topic filter and read the resulting question together.",
      ],
      [
        "Try another prompt",
        "Compare how a second prompt changes the direction or depth of the conversation.",
      ],
    ],
  },
  flair: {
    challenge:
      "Different social settings need different kinds of conversation starters.",
    decisions: [
      [
        "Offer context-specific browsing",
        "Give friends a starting view suited to their setting.",
      ],
      [
        "Keep search near the prompts",
        "Let a reader find a starter within the current context.",
      ],
    ],
    title: "Find a conversation starter for friends",
    setup:
      "Choose a setting, find an opener and reveal a follow-up to keep the conversation going.",
    choices: [
      [
        "Browse Friends",
        "Pick a prompt that would work with the group you have in mind.",
      ],
      [
        "Search within the library",
        "Use a keyword if you know what kind of conversation you want to start.",
      ],
    ],
  },
  "avalanche-defense": {
    challenge:
      "A lane-defense game has to make the consequences of tower types and positioning readable before the wave begins.",
    decisions: [
      [
        "Split planning and execution",
        "Use preparation time to let players place towers and judge the board before a wave.",
      ],
      [
        "Give towers distinct jobs",
        "Cannons cover lanes, frost buys time, and rails reward clustered targets.",
      ],
    ],
    title: "Prepare the lane defense",
    setup:
      "Three targets are entering one lane together while a second lane receives scattered enemies.",
    choices: [
      [
        "Use a rail tower for the cluster",
        "The clustered lane gives the rail a chance to hit several targets. The second lane still needs coverage.",
      ],
      [
        "Use frost to slow the cluster",
        "Slowing delays the pressure in that lane. A damage tower still has to finish the targets.",
      ],
    ],
  },
  "blizzard-market": {
    challenge:
      "A trading game should make exposure, price uncertainty, and longer-term results understandable within a short session.",
    decisions: [
      [
        "Use four fictional commodities",
        "Give players a small set of prices with distinct behavior and volatility.",
      ],
      [
        "Measure the whole position",
        "Track marked-to-market value so careful exposure matters alongside a correct prediction.",
      ],
    ],
    title: "Choose exposure before a price move",
    setup:
      "In this sample turn, Ice Ore is priced at 20 credits and falls to 17 after your action.",
    choices: [
      [
        "Buy five units",
        "The position costs 100 credits and is worth 85 after the move, a 15-credit drop.",
      ],
      [
        "Hold cash this turn",
        "You take no position and the sample price change leaves your cash balance unchanged.",
      ],
    ],
  },
  "frost-runner": {
    challenge:
      "An endless runner needs input that feels fair on phones and keyboards while still rewarding timing.",
    decisions: [
      [
        "Give jump timing some tolerance",
        "Use jump buffering and coyote time to account for near-edge inputs.",
      ],
      [
        "Keep progress visible mid-run",
        "Show distance, shards, and speed while the player reads the next obstacle.",
      ],
    ],
    title: "Time a jump on the sample track",
    setup: "Try the timing decisions behind a shared runner obstacle.",
    choices: [
      [
        "Time a jump",
        "Watch the gap to the first obstacle and jump when it comes into range.",
      ],
      [
        "Try a second run",
        "Compare the distance and shard counters after changing when you make the first jump.",
      ],
    ],
  },
  "ice-climber-clicker": {
    challenge:
      "Combining vehicle physics and an upgrade economy can leave players unsure whether they should push higher or mine where they are.",
    decisions: [
      [
        "Make the rig's limits visible",
        "Show fuel and hull state while the driver navigates the slope.",
      ],
      [
        "Connect digging to progress",
        "Turn ore into upgrades and use available shafts and altitude goals to set the next decision.",
      ],
    ],
    title: "Choose the next move on the slope",
    setup:
      "The sample rig has low fuel, some ore, and access to a nearby shaft.",
    choices: [
      [
        "Mine at the shaft",
        "You build the sample upgrade budget while staying near the current elevation.",
      ],
      [
        "Push toward the next altitude mark",
        "The rig makes progress up the slope and has less fuel in reserve for the descent.",
      ],
    ],
  },
  "puzzle-drift": {
    challenge:
      "Math prompts need to interact with racing performance while the player still has to read the road.",
    decisions: [
      [
        "Use nitro as a common reward",
        "Clean drifts and correct answers both help fund a boost.",
      ],
      [
        "Keep time pressure legible",
        "Show the short run timer and bring the puzzle prompt into the racing interface.",
      ],
    ],
    title: "Earn nitro on a sample lap",
    setup: "A clean drift ends as a number puzzle appears: 3, 6, 9, ?",
    choices: [
      [
        "Choose 12",
        "The sequence advances by three. The correct answer adds nitro for the next straight.",
      ],
      [
        "Choose 10",
        "The answer misses the pattern, so no puzzle nitro is added. The drift reward remains available.",
      ],
    ],
  },
  "snow-heist": {
    challenge:
      "A short branching game needs decisions that feel consequential even when the player has only a few seconds.",
    decisions: [
      [
        "Expose the important stats",
        "Show the time and stealth pressure of each route.",
      ],
      [
        "Let later choices inherit earlier ones",
        "Carry risk and tempo into subsequent scenes so route selection matters across the run.",
      ],
    ],
    title: "Choose an arcade route",
    setup:
      "The fictional character has one minute left in the sample run and must choose a route on the game board.",
    choices: [
      [
        "Take the slower branch",
        "The sample spends more time and keeps the stealth meter steadier.",
      ],
      [
        "Take the faster branch",
        "The sample keeps more time on the clock and raises the detection meter.",
      ],
    ],
  },
  "squad-rescue-relay": {
    challenge:
      "A player moving a rescue team through a changing arena must decide when a detour is worth the heat and time.",
    decisions: [
      [
        "Change movement while carrying",
        "Make carrying a civilian the point where route choice matters most.",
      ],
      [
        "Keep the threat dynamic",
        "Show heat buildup and spreading fire so players have to reevaluate the map during a run.",
      ],
    ],
    title: "Choose a return line",
    setup:
      "The sample team is carrying one person. The short route is heating up while a longer route stays clear.",
    choices: [
      [
        "Use the clear route",
        "The sample spends more time and builds less heat while carrying.",
      ],
      [
        "Use the short route",
        "The sample spends less time and takes on extra heat, approaching the drop threshold.",
      ],
    ],
  },
  "tap-to-thaw": {
    challenge:
      "An arrow-block puzzle has to teach players to understand depth and obstruction before a move works.",
    decisions: [
      [
        "Let players inspect every side",
        "Rotate the 3D board to read arrows and the lanes in front of them.",
      ],
      [
        "Treat a blocked move consistently",
        "Only eject a block when its arrow points along an unobstructed lane.",
      ],
    ],
    title: "Clear a two-block lane",
    setup:
      "A teal block points out of the front face. A white block sits in its path and has its own clear exit.",
    choices: [
      [
        "Try the teal block first",
        "The white block obstructs the lane. The teal block stays in place.",
      ],
      [
        "Slide the white block out",
        "The first block exits and clears the teal block’s lane for the next move.",
      ],
    ],
  },
  "zen-imf": {
    challenge:
      "People arriving with a broad financial question need to find the relevant comparison category before making an enquiry.",
    decisions: [
      [
        "Make product groups browsable",
        "Organize insurance, loans, and investment information by purpose.",
      ],
      [
        "Offer a handoff within the journey",
        "Make the expert enquiry available after readers have found the relevant product area.",
      ],
    ],
    title: "Build a product shortlist",
    setup:
      "Search the ZenIMF directory and prepare one enquiry across multiple product categories.",
    choices: [
      [
        "Browse insurance categories",
        "Select a category and add a product to the enquiry shortlist.",
      ],
      [
        "Browse loan or investment categories",
        "Switch categories and preview the combined enquiry without sending it.",
      ],
    ],
  },
  "garima-setu": {
    challenge:
      "Workers, households, and partners each need a clear understanding of how the foundation verifies, trains, and supports domestic workers.",
    decisions: [
      [
        "Describe the process in order",
        "Explain verification, training, and placement support as parts of the worker journey.",
      ],
      [
        "Make the public enquiry easy to find",
        "Keep programme details and registration pathways within reach of the relevant audience pages.",
      ],
    ],
    title: "Find a programme",
    setup:
      "Choose a path for a worker, a household or a trainee and preview an enquiry without sharing personal details.",
    choices: [
      [
        "Read about the programmes",
        "Follow how verification and training connect to the foundation’s placement support.",
      ],
      [
        "Find the registration path",
        "The registration path leads to a public intake form. The sample uses no personal information.",
      ],
    ],
  },
  shipcouriers: {
    challenge:
      "Senders need to see how parcel details affect the quote before they choose a service and provide collection details.",
    decisions: [
      [
        "Quote the parcel first",
        "Collect the route and package details once so every service can be compared for the same shipment.",
      ],
      [
        "Carry the selection into booking",
        "Keep the service, route and price together when moving from a quote to collection and payment.",
      ],
    ],
    title: "Compare delivery quotes",
    setup:
      "Change the destination or weight, pick a service and preview the booking. Rates and delivery estimates are fictional.",
    choices: [
      [
        "Compare services",
        "A change to the parcel weight updates both quotes. The selected service stays visible.",
      ],
      [
        "Review the booking",
        "Check the final route and service. Go back to edit the parcel without entering payment details.",
      ],
    ],
  },
  xpresseato: {
    challenge:
      "Xpresseato needed an internal administration application for its food delivery platform.",
    decisions: [
      [
        "Focus on the administration experience",
        "The project covers an internal operations surface for the platform.",
      ],
      [
        "Keep the sample independent",
        "The portfolio walkthrough uses a fictional order queue with illustrative actions.",
      ],
    ],
    title: "Manage a delivery queue",
    setup:
      "Follow a delayed order from kitchen to courier. Archive delivered orders to clear the queue. All orders are fictional.",
    choices: [
      [
        "Review the delayed sample order",
        "The order remains open and is marked for a status check before anyone updates the customer.",
      ],
      [
        "Review the completed sample order",
        "The order already has a delivery confirmation and can leave the active example queue.",
      ],
    ],
  },
} satisfies Record<string, Walkthrough>;

export type ProjectSlug = keyof typeof PROJECT_WALKTHROUGHS;

export function hasWalkthrough(slug: string): slug is ProjectSlug {
  return Object.hasOwn(PROJECT_WALKTHROUGHS, slug);
}
