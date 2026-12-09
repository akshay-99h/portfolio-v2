"use client";

import { ArrowRight, ArrowUpRight, Search, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState, useSyncExternalStore } from "react";

import { localWorkPreview } from "@/lib/data/local-work-previews";
import { PROJECTS } from "@/lib/data/projects";
import { WORK_PREVIEWS } from "@/lib/data/work-catalog";
import localPreviewStyles from "./local-preview.module.css";
import styles from "./studio-pages.module.css";

const shown = new Set<string>(WORK_PREVIEWS.map(({ slug }) => slug));
const archive = PROJECTS.filter(({ slug }) => !shown.has(slug));

// The hostname only changes when the document itself is replaced.
const subscribeToHost = () => () => {};
const serverIsLoopback = () => false;

function isLoopback() {
  return ["127.0.0.1", "localhost", "[::1]"].includes(window.location.hostname);
}

function ProjectsSection() {
  const showLocalPreviews = useSyncExternalStore(
    subscribeToHost,
    isLoopback,
    serverIsLoopback,
  );
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const search = query.trim().toLowerCase();
  const featured = WORK_PREVIEWS.filter((project) =>
    [project.name, project.description, project.stack].some((value) =>
      value.toLowerCase().includes(search),
    ),
  );
  const archived = archive.filter((project) =>
    [project.name, project.platform, project.summary].some((value) =>
      value.toLowerCase().includes(search),
    ),
  );
  const count = featured.length + archived.length;

  return (
    <main className={styles.container}>
      <div className={styles.workToolbar}>
        <div>
          <h1 className={styles.heading}>Work</h1>
          <p className={styles.lede}>
            Web apps, desktop tools, and data products I’ve built.
          </p>
        </div>
        <div className={styles.search}>
          <Search size={18} aria-hidden="true" />
          <label className="sr-only" htmlFor="find-projects">
            Find a project
          </label>
          <input
            id="find-projects"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Find a project"
            ref={input}
            type="search"
            value={query}
          />
          {query && (
            <button
              aria-label="Clear search"
              type="button"
              onClick={() => {
                setQuery("");
                input.current?.focus();
              }}
            >
              <X size={17} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
      {search && (
        <output className="mt-4 block text-sm text-muted-foreground">
          {count
            ? `${count} ${count === 1 ? "project" : "projects"} found`
            : "No projects match your search."}
        </output>
      )}
      {featured.length > 0 && (
        <div className={styles.workGrid}>
          {featured.map((project) => (
            <article
              data-reveal
              id={project.slug}
              key={project.slug}
              className={
                project.slug === "roamline" && !search
                  ? `${styles.project} ${styles.featuredProject}`
                  : styles.project
              }
            >
              <Image
                src={`/work-previews/${project.image}`}
                alt={project.alt}
                width={project.imageSize[0]}
                height={project.imageSize[1]}
                sizes={
                  project.slug === "roamline" && !search
                    ? "(min-width: 1240px) 720px, (min-width: 577px) 55vw, 92vw"
                    : "(min-width: 1240px) 580px, (min-width: 577px) 46vw, 92vw"
                }
                preload={project.slug === "roamline"}
                className={styles.projectImage}
              />
              <div className={styles.projectDetails}>
                <h2>{project.name}</h2>
                <p className={styles.projectDescription}>
                  {project.description}
                </p>
                <p className={styles.projectStack}>{project.stack}</p>
                <div className={localPreviewStyles.actions}>
                  {showLocalPreviews && (
                    <a
                      href={localWorkPreview(project.slug)}
                      className={localPreviewStyles.preview}
                      aria-label={`Local preview of ${project.name} (opens in a new tab)`}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      Local preview{" "}
                      <ArrowUpRight aria-hidden="true" size={16} />
                    </a>
                  )}
                  {"caseStudy" in project ? (
                    <Link
                      href={`/projects/${project.caseStudy}`}
                      className={styles.projectLink}
                      aria-label={`Read the ${project.name} case study`}
                    >
                      Case study <ArrowRight aria-hidden="true" size={17} />
                    </Link>
                  ) : "href" in project ? (
                    <a
                      href={project.href}
                      className={styles.projectLink}
                      aria-label={`Open ${project.name}`}
                    >
                      Open app <ArrowUpRight aria-hidden="true" size={17} />
                    </a>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {archived.length > 0 && (
        <details
          className={styles.projectIndex}
          open={search ? true : undefined}
        >
          <summary>Earlier work</summary>
          <ul>
            {archived.map((project) => (
              <li key={project.slug} id={project.slug}>
                <div>
                  <h3>{project.name}</h3>
                  <p>{project.platform}</p>
                </div>
                {project.link && (
                  <a
                    href={project.link.href}
                    aria-label={`Open ${project.name}`}
                    className={styles.projectLink}
                  >
                    Open <ArrowUpRight aria-hidden="true" size={16} />
                  </a>
                )}
              </li>
            ))}
          </ul>
        </details>
      )}
    </main>
  );
}

export { ProjectsSection };
