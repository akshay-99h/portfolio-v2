// A selection from the four app libraries, edited for the guest previews.
type Prompt = readonly [category: string, text: string, followUp?: string];
const libraries = {
  verve: [
    ["Openers", "What have you enjoyed learning lately?"],
    ["Openers", "What’s something you wish people opened with more often?"],
    [
      "Openers",
      "Are you more into coffee runs, dessert spots or full dinners?",
    ],
    [
      "First conversations",
      "What’s a harmless topic you become weirdly decisive about?",
    ],
    ["First conversations", "What small thing always improves your day?"],
    [
      "First conversations",
      "What could you talk about for twenty minutes without preparing?",
    ],
    ["Reflection", "What habit would you like more time for?"],
    ["Reflection", "Which part of an ordinary day would you miss most?"],
    ["Reflection", "What do you wish a friend had told you a year ago?"],
  ],
  voxa: [
    ["Caption", "A quiet morning worth keeping."],
    ["Caption", "The long way home was the good part."],
    ["Caption", "Wore white near coffee. Brave, I know."],
    ["Caption", "A pizza this good doesn’t need a caption."],
    [
      "Profile",
      "I keep a spreadsheet ranking every bagel place within walking distance.",
    ],
    ["Profile", "A small thing I get unusually excited about is…"],
    [
      "Profile",
      "I go crazy for a diner with a menu so long it needs a table of contents.",
    ],
    ["Bio", "City walks, early trains and the occasional missed stop."],
    ["Bio", "I draw buildings and collect the pencils left on café tables."],
    [
      "Bio",
      "Still trying to beat my mum at the crossword. She does it in pen.",
    ],
  ],
  relume: [
    ["Everyday", "When did you feel especially supported this week?"],
    ["Everyday", "What was the funniest thing you saw today?"],
    ["Everyday", "What do you wish I understood about your week?"],
    ["Memories", "What moment from our first year still makes you smile?"],
    ["Memories", "Which of our old traditions deserves a comeback?"],
    ["Memories", "When did a small gesture mean more to you than I realised?"],
    [
      "Looking ahead",
      "What’s one ordinary day you’d like us to plan together?",
    ],
    ["Looking ahead", "What tiny ritual could we keep even on a busy day?"],
    [
      "Looking ahead",
      "Which corner of our city would you like to explore with me?",
    ],
  ],
  flair: [
    [
      "Friends",
      "What’s a tiny skill you could teach us in five minutes?",
      "Who would make the most patient teacher here?",
    ],
    [
      "Friends",
      "What’s the best thing you’ve borrowed from a friend?",
      "Did you end up buying one for yourself?",
    ],
    [
      "Friends",
      "What local place would you take a new friend to?",
      "What do you usually order there?",
    ],
    [
      "Coffee",
      "Do you read in a busy café, or do you need total quiet?",
      "What book have you taken out with you lately?",
    ],
    [
      "Coffee",
      "Is this your usual spot? I’m looking for a new place to work.",
      "Which table would you pick?",
    ],
    [
      "Coffee",
      "What’s your ideal slow Sunday?",
      "When did you last get to have one?",
    ],
    [
      "Work",
      "What’s one small change that made your week easier?",
      "How did you come across it?",
    ],
    [
      "Work",
      "What’s the oddest job you’ve ever had?",
      "What do you still use from that job?",
    ],
    [
      "Work",
      "What are you curious about outside your field?",
      "Is there a good place for a beginner to start?",
    ],
  ],
} as const satisfies Record<string, readonly Prompt[]>;

export type Library = keyof typeof libraries;
export function promptTopics(library: Library) {
  return [...new Set(libraries[library].map((item) => item[0]))];
}

export function promptList(
  library: Library,
  topic: string,
  search: string,
  saved: string[] | null,
  drafts: Record<string, string> = {},
) {
  const list: readonly Prompt[] = libraries[library];
  const query = search.trim().toLowerCase();
  return list.filter(
    ([category, text]) =>
      (!topic || category === topic) &&
      (!saved || saved.includes(text)) &&
      `${category} ${text} ${drafts[text] ?? ""}`.toLowerCase().includes(query),
  );
}
