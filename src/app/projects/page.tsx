import type { Metadata } from "next";

import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { ProjectsSection } from "@/components/sections/projects";

import styles from "@/components/sections/studio-pages.module.css";

const DESCRIPTION =
  "Software projects by Akshay Prabhat Mishra. Screenshots, technical notes, and links to the work.";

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
      <ProjectsSection />
      <Footer />
    </div>
  );
}
