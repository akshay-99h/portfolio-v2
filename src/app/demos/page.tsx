import type { Metadata } from "next";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { ProjectsSection } from "@/components/sections/projects";
import styles from "@/components/sections/studio-pages.module.css";
import { isGameDemo } from "@/lib/data/game-demos";
import { PROJECT_CASES } from "@/lib/data/project-cases";

export const metadata: Metadata = {
  title: "Interactive demos",
  description:
    "Try the AKXOST portfolio in your browser. Explore client workflows, developer tools, data visualizations, community sites and playable games.",
  alternates: { canonical: "/demos" },
};

const titles = Object.fromEntries(
  PROJECT_CASES.map(({ projectSlug, walkthrough, summary }) => [
    projectSlug,
    isGameDemo(projectSlug) ? summary : walkthrough.title,
  ]),
);

export default function DemoDirectory() {
  return (
    <div className={styles.page}>
      <Header />
      <ProjectsSection demoTitles={titles} />
      <Footer />
    </div>
  );
}
