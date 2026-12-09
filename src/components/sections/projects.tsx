"use client";

import { ArrowRight, ArrowUpRight, Search, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { localWorkPreview } from "@/lib/data/local-work-previews";
import { PROJECTS } from "@/lib/data/projects";
import { WORK_PREVIEWS } from "@/lib/data/work-catalog";
import {
  WORK_CATEGORIES,
  type WorkCategory,
  workCategory,
} from "@/lib/data/work-categories";
import { lockScroll, unlockScroll } from "@/lib/scroll-lock";
import localPreviewStyles from "./local-preview.module.css";
import styles from "./studio-pages.module.css";

type WorkPreview = (typeof WORK_PREVIEWS)[number];
type Demo = { name: string; href: string };
type CategoryFilter = WorkCategory | "all";

const featured = WORK_PREVIEWS[0];
const knownGroups = new Map(PROJECTS.map(({ slug, group }) => [slug, group]));
const shown = new Set<string>(WORK_PREVIEWS.map(({ slug }) => slug));
const groups = WORK_CATEGORIES.map((category) => ({
  ...category,
  previews: WORK_PREVIEWS.filter(
    (project) =>
      workCategory(project.slug, knownGroups.get(project.slug)) === category.id,
  ),
  index: PROJECTS.filter(
    (project) =>
      !shown.has(project.slug) &&
      workCategory(project.slug, project.group) === category.id,
  ),
}));

const subscribeToHost = () => () => {};
const serverIsLoopback = () => false;

function isLoopback() {
  return ["127.0.0.1", "localhost", "[::1]"].includes(window.location.hostname);
}

function ProjectsSection({
  hostedPreviews,
}: {
  hostedPreviews: Record<string, string>;
}) {
  const showLocalPreviews = useSyncExternalStore(
    subscribeToHost,
    isLoopback,
    serverIsLoopback,
  );
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [demo, setDemo] = useState<Demo>();
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const element = dialog.current;
    return () => {
      if (element?.open) unlockScroll();
    };
  }, []);

  function openDemo(next: Demo, trigger: HTMLButtonElement) {
    if (!dialog.current) return;
    opener.current = trigger;
    setDemo(next);
    dialog.current.showModal();
    lockScroll();
  }

  function closeDemo() {
    setDemo(undefined);
    unlockScroll();
    opener.current?.focus();
  }

  function demoUrl(slug: string) {
    return (
      (showLocalPreviews ? localWorkPreview(slug) : undefined) ??
      (Object.hasOwn(hostedPreviews, slug) ? hostedPreviews[slug] : undefined)
    );
  }

  const search = query.trim().toLowerCase();
  const showFeatured = !search && category === "all";
  const matchesSearch = (values: readonly string[]) =>
    values.some((value) => value.toLowerCase().includes(search));

  const visibleGroups = groups
    .filter((group) => category === "all" || group.id === category)
    .map((group) => ({
      ...group,
      previews: group.previews.filter(
        (project) =>
          (!showFeatured || project.slug !== featured.slug) &&
          matchesSearch([
            project.name,
            project.description,
            project.stack,
            group.name,
          ]),
      ),
      index: group.index.filter((project) =>
        matchesSearch([
          project.name,
          project.slug,
          project.summary,
          project.details,
          project.platform,
          group.name,
        ]),
      ),
    }))
    .filter((group) => group.previews.length || group.index.length);
  const count = visibleGroups.reduce(
    (total, group) => total + group.previews.length + group.index.length,
    Number(showFeatured),
  );

  function demoButton(name: string, href: string) {
    return (
      <button
        type="button"
        className={localPreviewStyles.preview}
        aria-label={`Try the ${name} sample demo`}
        onClick={(event) => openDemo({ name, href }, event.currentTarget)}
      >
        Try demo <ArrowRight aria-hidden="true" size={16} />
      </button>
    );
  }

  function preview(project: WorkPreview, priority = false) {
    const href = "demo" in project ? project.demo : demoUrl(project.slug);
    const brokerDesk =
      project.slug === "big-buck-real-estates" && href
        ? new URL("/desk", href).href
        : undefined;
    return (
      <article
        data-reveal
        id={project.slug}
        key={project.slug}
        className={
          priority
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
            priority
              ? "(min-width: 1240px) 720px, (min-width: 577px) 55vw, 92vw"
              : "(min-width: 1240px) 580px, (min-width: 577px) 46vw, 92vw"
          }
          preload={priority}
          className={styles.projectImage}
        />
        <div className={styles.projectDetails}>
          {priority && (
            <p className={localPreviewStyles.featureLabel}>Featured project</p>
          )}
          <h3>{project.name}</h3>
          <p className={styles.projectDescription}>{project.description}</p>
          <p className={styles.projectStack}>{project.stack}</p>
          <div className={localPreviewStyles.actions}>
            {href && demoButton(project.name, href)}
            {brokerDesk && (
              <button
                type="button"
                className={styles.projectLink}
                onClick={(event) =>
                  openDemo(
                    { name: "Big Buck Broker Desk", href: brokerDesk },
                    event.currentTarget,
                  )
                }
              >
                Broker desk <ArrowRight size={16} aria-hidden="true" />
              </button>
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
                aria-label={`Visit ${project.name}`}
              >
                Visit site <ArrowUpRight aria-hidden="true" size={17} />
              </a>
            ) : null}
          </div>
        </div>
      </article>
    );
  }

  return (
    <main className={styles.container}>
      <div className={styles.workToolbar}>
        <div>
          <h1 className={styles.heading}>Work</h1>
          <p className={styles.lede}>
            Software I build for teams. Try the workflows with sample data.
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
      <fieldset className={localPreviewStyles.filters}>
        <legend className="sr-only">Filter by project category</legend>
        {[{ id: "all" as const, name: "All projects" }, ...WORK_CATEGORIES].map(
          (group) => (
            <button
              key={group.id}
              type="button"
              aria-pressed={category === group.id}
              onClick={() => setCategory(group.id)}
            >
              {group.name}
            </button>
          ),
        )}
      </fieldset>
      {(search || category !== "all") && (
        <output className="mt-4 block text-sm text-muted-foreground">
          {count
            ? `${count} ${count === 1 ? "project" : "projects"} found`
            : "No projects match your search."}
        </output>
      )}
      {showFeatured && (
        <section
          aria-label="Featured project"
          className={localPreviewStyles.feature}
        >
          {preview(featured, true)}
        </section>
      )}
      {visibleGroups.map((group) => (
        <section
          className={localPreviewStyles.category}
          aria-labelledby={`category-${group.id}`}
          key={group.id}
        >
          <h2 id={`category-${group.id}`}>{group.name}</h2>
          {group.previews.length > 0 && (
            <div className={styles.workGrid}>
              {group.previews.map((project) => preview(project))}
            </div>
          )}
          {group.index.length > 0 && (
            <ul className={localPreviewStyles.index}>
              {group.index.map((project) => {
                const href = demoUrl(project.slug);
                return (
                  <li key={project.slug} id={project.slug}>
                    <h3>{project.name}</h3>
                    <p>{project.summary}</p>
                    <div className={localPreviewStyles.actions}>
                      {href && demoButton(project.name, href)}
                      {project.link && (
                        <a
                          href={project.link.href}
                          aria-label={`Visit ${project.name}`}
                          className={styles.projectLink}
                        >
                          Visit site{" "}
                          <ArrowUpRight aria-hidden="true" size={16} />
                        </a>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ))}
      <dialog
        ref={dialog}
        aria-labelledby="work-demo-title"
        className={localPreviewStyles.dialog}
        onClose={closeDemo}
      >
        <div className={localPreviewStyles.dialogLayout}>
          <header className={localPreviewStyles.bar}>
            <h2 id="work-demo-title">{demo?.name ?? "Project demo"}</h2>
            <div className={localPreviewStyles.actions}>
              {demo && (
                <a
                  href={demo.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={localPreviewStyles.external}
                >
                  <span>Open full page</span>{" "}
                  <ArrowUpRight aria-hidden="true" size={16} />
                </a>
              )}
              <button
                type="button"
                aria-label="Close demo"
                className={localPreviewStyles.close}
                onClick={() => dialog.current?.close()}
              >
                <X aria-hidden="true" size={20} />
              </button>
            </div>
          </header>
          {demo && (
            <iframe
              className={localPreviewStyles.frame}
              src={demo.href}
              title={`${demo.name} sample demo`}
              referrerPolicy="no-referrer"
              sandbox={
                demo.href.startsWith("/")
                  ? undefined
                  : "allow-scripts allow-same-origin allow-forms allow-downloads"
              }
            />
          )}
        </div>
      </dialog>
    </main>
  );
}

export { ProjectsSection };
