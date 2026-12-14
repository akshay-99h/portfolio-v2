import { ArrowLeft, ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getSecurityWork,
  SECURITY_WORK,
  securityProject,
} from "@/lib/data/security-work";
import styles from "../security.module.css";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return SECURITY_WORK.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const work = getSecurityWork((await params).slug);
  if (!work) return {};
  const url = `/security/${work.slug}`;
  const project = securityProject(work.project);
  const images = project.screenshot
    ? [
        {
          url: project.screenshot.src,
          width: project.screenshot.width,
          height: project.screenshot.height,
          alt: project.screenshot.alt,
        },
      ]
    : undefined;
  return {
    title: work.title,
    description: work.summary,
    alternates: { canonical: url },
    openGraph: {
      title: work.title,
      description: work.summary,
      url,
      type: "article",
      images,
    },
    twitter: {
      title: work.title,
      description: work.summary,
      card: "summary_large_image",
      images: images?.map(({ url: src }) => src),
    },
  };
}

export default async function SecurityCasePage({ params }: Props) {
  const work = getSecurityWork((await params).slug);
  if (!work) notFound();
  const project = securityProject(work.project);
  const projectUrl = `/projects/${project.slug}`;

  return (
    <main id="security-main" className={`${styles.shell} ${styles.caseStudy}`}>
      <Link href="/security#work" className={styles.textLink}>
        <ArrowLeft size={17} aria-hidden="true" /> Security &amp; cloud work
      </Link>
      <header className={styles.caseHeader}>
        <p className={styles.caseMeta}>
          {project.name} · {work.topics.join(" · ")}
        </p>
        <h1>{work.title}</h1>
        <p>{work.summary}</p>
      </header>
      <div className={styles.caseLayout}>
        <section aria-labelledby="risk-heading">
          <h2 id="risk-heading">The risk</h2>
          <p>{work.risk}</p>
        </section>
        <section aria-labelledby="controls-heading">
          <h2 id="controls-heading">Design controls</h2>
          <dl className={styles.controls}>
            {work.controls.map(([label, detail]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{detail}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
      <section aria-labelledby="evidence-heading" className={styles.evidence}>
        <div>
          <h2 id="evidence-heading">See the work</h2>
          <p>{work.evidence}</p>
          <div className={styles.actions}>
            <Link href={`${projectUrl}/demo`} className={styles.primary}>
              Try the demo <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
            <Link href={projectUrl} className={styles.textLink}>
              Full project case study{" "}
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
        {project.screenshot && (
          <Image
            src={project.screenshot.src}
            alt={project.screenshot.alt}
            width={project.screenshot.width}
            height={project.screenshot.height}
            sizes="(max-width: 48rem) 92vw, 46vw"
          />
        )}
      </section>
    </main>
  );
}
