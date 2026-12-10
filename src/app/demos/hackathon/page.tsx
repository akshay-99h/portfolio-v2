import type { Metadata, Viewport } from "next";

import { HackathonPortal } from "./hackathon-portal";

export const metadata: Metadata = {
  title: "Open Circuit Hackathon Portal Demo",
  description:
    "Try an in-person New Delhi hackathon portal with sample applications, team formation, submissions, judging, and prize announcements.",
  alternates: { canonical: "/demos/hackathon" },
  openGraph: {
    title: "Open Circuit Hackathon Portal Demo",
    description:
      "Explore a sample event from registration in New Delhi through the final prize announcements.",
    type: "website",
    url: "/demos/hackathon",
    images: [
      {
        url: "/work-previews/open-circuit.jpg",
        width: 1096,
        height: 675,
        alt: "Open Circuit’s dark event landing page",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Open Circuit Hackathon Portal Demo",
    description: "A sample event registration and organizer portal.",
    images: ["/work-previews/open-circuit.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#08090b",
  colorScheme: "dark",
};

export default function HackathonPage() {
  return <HackathonPortal />;
}
