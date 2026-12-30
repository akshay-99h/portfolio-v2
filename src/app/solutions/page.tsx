import type { Viewport } from "next";
import { Closing } from "@/components/studio/closing";
import pages from "@/components/studio/pages.module.css";
import { Partners } from "@/components/studio/partners";
import { SolutionTour } from "@/components/studio/solution-tour";
import styles from "@/components/studio/studio.module.css";
import { StudioPage } from "@/components/studio/studio-page";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Solutions for founders and teams | AKXOST",
  description:
    "Launch a product, run your business in one place, put AI to work, build a game, stay secure and win customers. One team for all of it.",
  path: "/solutions",
});

export const viewport: Viewport = { themeColor: "#080d24" };

export default function SolutionsPage() {
  return (
    <StudioPage>
      <main id="main">
        <div className={styles.night} data-night="solid">
          <header className={`${styles.shell} ${pages.intro}`}>
            <h1>What do you need to get done?</h1>
            <p>
              Pick one, or bring us the whole list. The same team carries it
              from the first plan to daily use.
            </p>
          </header>
          <SolutionTour />
          <Partners />
        </div>
        <Closing href="/work" label="See our work" />
      </main>
    </StudioPage>
  );
}
