export const TRACKS = [
  {
    name: "Better neighbourhoods",
    prompt: "Make the place you live easier to navigate, share, or care for.",
    example: "A quiet-route planner for people who walk or cycle.",
  },
  {
    name: "Tools for builders",
    prompt: "Give a small team back time they spend on everyday chores.",
    example: "A handover tool that turns scattered notes into next steps.",
  },
  {
    name: "Play & learn",
    prompt: "Teach a real skill through a small, repeatable game.",
    example: "A two-player game for learning to spot unreliable sources.",
  },
] as const;

export const AGENDA = [
  {
    label: "Applications close",
    date: "2027-01-13T20:00:00+05:30",
    day: "Wed, 13 Jan",
    time: "20:00",
    detail: "Submit your application.",
  },
  {
    label: "Opening and team formation",
    date: "2027-01-15T18:00:00+05:30",
    day: "Fri, 15 Jan",
    time: "18:00",
    detail: "Meet the mentors, find teammates, and pick a track.",
  },
  {
    label: "Submissions close",
    date: "2027-01-17T18:00:00+05:30",
    day: "Sun, 17 Jan",
    time: "18:00",
    detail: "Send your idea and demo to the review queue.",
  },
  {
    label: "Demos and prize ceremony",
    date: "2027-01-17T20:00:00+05:30",
    day: "Sun, 17 Jan",
    time: "20:00",
    detail: "See the projects and meet the winning teams.",
  },
] as const;

export const PRIZES = [
  { title: "First place", amount: "₹50,000" },
  { title: "Second place", amount: "₹30,000" },
  { title: "Best first hack", amount: "₹20,000" },
] as const;

export type Application = {
  id: string;
  name: string;
  email: string;
  role: string;
  status: "Pending" | "Approved" | "Declined";
};

export type Team = {
  id: string;
  name: string;
  members: string[];
  track: number;
  title: string;
  pitch: string;
  status: "Draft" | "Submitted" | "Shortlisted";
};

export type WallPost = {
  id: string;
  name: string;
  message: string;
  hidden: boolean;
};

export type CircuitState = {
  participant: string | null;
  applications: Application[];
  teams: Team[];
  winners: [string, string, string];
  published: boolean;
  posts: WallPost[];
};

export const INITIAL_CIRCUIT: CircuitState = {
  participant: null,
  applications: [
    {
      id: "sam",
      name: "Sam Desai",
      email: "sam@example.test",
      role: "Developer",
      status: "Approved",
    },
    {
      id: "rhea",
      name: "Rhea Shah",
      email: "rhea@example.test",
      role: "Designer",
      status: "Pending",
    },
    {
      id: "noor",
      name: "Noor Khan",
      email: "noor@example.test",
      role: "Researcher",
      status: "Approved",
    },
  ],
  teams: [
    {
      id: "soft-reset",
      name: "Soft Reset",
      members: ["sam"],
      track: 1,
      title: "Handover",
      pitch:
        "Turn notes from a busy shift into a handover the next person can pick up.",
      status: "Submitted",
    },
    {
      id: "sunday-club",
      name: "Sunday Club",
      members: ["noor"],
      track: 0,
      title: "Quiet Routes",
      pitch:
        "Find quieter walking routes by pairing community notes with street data.",
      status: "Shortlisted",
    },
  ],
  winners: ["", "", ""],
  published: false,
  posts: [
    {
      id: "wall-1",
      name: "sam.codes",
      message:
        "We have room for one more on Soft Reset. Anyone up for design and testing?",
      hidden: false,
    },
    {
      id: "wall-2",
      name: "noor.walks",
      message:
        "Our first Quiet Routes sketch is a mess. We found someone to try it anyway.",
      hidden: false,
    },
    {
      id: "wall-3",
      name: "open.circuit",
      message:
        "Mentor desk opens at 19:30. Bring the bit of your project you’re stuck on.",
      hidden: false,
    },
  ],
};

export function countdown(now: number) {
  const next = AGENDA.find((event) => Date.parse(event.date) > now);
  const seconds = next ? Math.floor((Date.parse(next.date) - now) / 1000) : 0;
  return {
    label: next?.label ?? "Event finished",
    units: [
      { unit: "Days", value: Math.floor(seconds / 86400) },
      { unit: "Hours", value: Math.floor((seconds % 86400) / 3600) },
      { unit: "Min", value: Math.floor((seconds % 3600) / 60) },
      { unit: "Sec", value: seconds % 60 },
    ],
  };
}
