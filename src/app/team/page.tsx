import type { Viewport } from "next";
import { Closing } from "@/components/studio/closing";
import { EXPERTISE } from "@/components/studio/content";
import { LineArt } from "@/components/studio/line-art";
import pages from "@/components/studio/pages.module.css";
import styles from "@/components/studio/studio.module.css";
import { StudioPage } from "@/components/studio/studio-page";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Our team's expertise | AKXOST",
  description:
    "One team for product design, web and mobile, games and 3D, AI, cloud, security, growth and technical leadership.",
  path: "/team",
});

export const viewport: Viewport = { themeColor: "#080d24" };

export default function TeamPage() {
  return (
    <StudioPage>
      <main id="main">
        <div
          className={`${styles.night} ${pages.teamNight}`}
          data-night="solid"
        >
          <header className={`${styles.shell} ${pages.teamHero}`}>
            <div>
              <h1>All the expertise your product needs</h1>
              <p>
                Specialists who work from one plan, so you never have to pass
                messages between agencies.
              </p>
            </div>
            <div className={pages.teamArt}>
              <LineArt name="cube" />
            </div>
          </header>
        </div>
        <section
          className={`${styles.shell} ${pages.expertise}`}
          aria-label="Our expertise"
        >
          {EXPERTISE.map(([name, text]) => (
            <div key={name}>
              <h2>{name}</h2>
              <p>{text}</p>
            </div>
          ))}
        </section>
        <Closing href="/solutions" label="See our solutions" />
      </main>
    </StudioPage>
  );
}
