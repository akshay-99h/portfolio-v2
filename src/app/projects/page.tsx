import type { Metadata } from "next";

import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { ProjectsSection } from "@/components/sections/projects";
import styles from "@/components/sections/studio-pages.module.css";

import { DEMO_TITLES } from "@/lib/data/project-cases";

const DESCRIPTION =
  "Browse software by Akshay Prabhat Mishra across business tools, developer tooling, event platforms, and games. See case studies and try sample demos.";

export const metadata: Metadata = {
  title: "Work",
  description: DESCRIPTION,
  alternates: { canonical: "/projects" },
  openGraph: {
    title: "Work | Akxost",
    description: DESCRIPTION,
    url: "/projects",
  },
};

export default function ProjectsPage() {
  return (
    <div className={styles.page}>
      <Header />
      <ProjectsSection directory="work" titles={DEMO_TITLES} />
      <Footer />
    </div>
  );
}
