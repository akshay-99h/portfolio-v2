import type { Metadata } from "next";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { ProjectsSection } from "@/components/sections/projects";
import styles from "@/components/sections/studio-pages.module.css";
import { DEMO_TITLES } from "@/lib/data/project-cases";

export const metadata: Metadata = {
  title: "Interactive demos",
  description:
    "Try the AKXOST portfolio in your browser. Explore client workflows, developer tools, data visualizations, community sites and playable games.",
  alternates: { canonical: "/demos" },
};

export default function DemoDirectory() {
  return (
    <div className={styles.page}>
      <Header />
      <ProjectsSection directory="demos" titles={DEMO_TITLES} />
      <Footer />
    </div>
  );
}
