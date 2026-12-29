import type { Metadata } from "next";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { DemoDirectory } from "@/components/projects/demo-directory";
import styles from "@/components/sections/studio-pages.module.css";
import { DEMO_GROUPS } from "@/lib/data/work-directory";

export const metadata: Metadata = {
  title: "Interactive demos",
  description:
    "Try the AKXOST portfolio in your browser. Explore client workflows, developer tools, data visualizations, community sites and playable games.",
  alternates: { canonical: "/demos" },
};

export default function DemosPage() {
  return (
    <div className={styles.page}>
      <Header />
      <DemoDirectory groups={DEMO_GROUPS} />
      <Footer />
    </div>
  );
}
