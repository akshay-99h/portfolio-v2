"use client";

import { ArrowRight, ArrowUpRight, Search, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";

import {
  setDirectoryFilters,
  useDirectoryFilters,
} from "@/components/projects/directory-link";
import {
  type DirectoryFilters,
  filterSuffix,
  matchProjects,
  searchLimit,
} from "@/lib/data/directory-filters";
import { projectCasePath } from "@/lib/data/project-case-path";
import { PROJECTS } from "@/lib/data/projects";
import { WORK_PREVIEWS } from "@/lib/data/work-catalog";
import { WORK_CATEGORIES, workCategory } from "@/lib/data/work-categories";
import { liveWorkSite } from "@/lib/data/work-live-sites";
import localPreviewStyles from "./local-preview.module.css";
import styles from "./studio-pages.module.css";

type WorkPreview = (typeof WORK_PREVIEWS)[number];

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

function ProjectsSection({
  directory,
  titles,
}: {
  directory: "demos" | "work";
  titles: Readonly<Record<string, string>>;
}) {
  const isDemos = directory === "demos";
  const { query, category } = useDirectoryFilters();
  const suffix = filterSuffix({ query, category });
  const setQuery = (query: string) => setDirectoryFilters({ query, category });
  const setCategory = (category: DirectoryFilters["category"]) =>
    setDirectoryFilters({ query, category });
  const input = useRef<HTMLInputElement>(null);

  const filters = [
    { id: "all" as const, name: isDemos ? "All demos" : "All projects" },
    ...WORK_CATEGORIES,
  ];
  const search = query.trim().toLowerCase();
  const showFeatured = !isDemos && !search && category === "all";
  const matchesSearch = matchProjects(search);

  const visibleGroups = groups
    .filter((group) => category === "all" || group.id === category)
    .map((group) => ({
      ...group,
      previews: group.previews.filter(
        (project) =>
          (!showFeatured || project.slug !== featured.slug) &&
          matchesSearch([
            project.name,
            project.slug,
            titles[project.slug] ?? "",
            project.description,
            project.stack,
            group.name,
          ]),
      ),
      index: group.index.filter((project) =>
        matchesSearch([
          project.name,
          project.slug,
          titles[project.slug] ?? "",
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

  function projectActions(slug: string, name: string) {
    const liveSite = liveWorkSite(slug);
    return (
      <>
        <Link
          href={`${projectCasePath(slug)}/demo${suffix}`}
          prefetch={false}
          className={localPreviewStyles.preview}
          aria-label={`Try the ${name} demo`}
        >
          Try demo <ArrowRight aria-hidden="true" size={16} />
        </Link>
        {caseLink(slug, name)}
        {liveSite && (
          <a
            href={liveSite}
            className={styles.projectLink}
            aria-label={`Visit ${name}`}
          >
            Visit site <ArrowUpRight aria-hidden="true" size={16} />
          </a>
        )}
      </>
    );
  }

  function caseLink(slug: string, name: string) {
    return (
      <Link
        href={projectCasePath(slug) + suffix}
        prefetch={false}
        className={styles.projectLink}
        aria-label={`Read the ${name} case study`}
      >
        Case study <ArrowRight aria-hidden="true" size={17} />
      </Link>
    );
  }

  function preview(project: WorkPreview, priority = false) {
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
            {projectActions(project.slug, project.name)}
          </div>
        </div>
      </article>
    );
  }

  return (
    <main className={styles.container} data-directory={directory}>
      <div className={styles.workToolbar}>
        <div>
          <h1 className={styles.heading}>{isDemos ? "Demos" : "Work"}</h1>
          <p className={styles.lede}>
            {isDemos
              ? "Try a project or play a game right here. The demos use sample data."
              : "Software I build for teams. Explore a case study or try a demo."}
          </p>
          {!isDemos && (
            <div className={localPreviewStyles.actions}>
              <Link
                href={`/demos${suffix}`}
                className={styles.projectLink}
                prefetch={false}
              >
                Browse all demos <ArrowRight aria-hidden="true" size={16} />
              </Link>
              <Link href="/security" className={styles.projectLink}>
                Security &amp; Cloud portfolio{" "}
                <ArrowRight aria-hidden="true" size={16} />
              </Link>
            </div>
          )}
        </div>
        <div className={styles.search}>
          <Search size={18} aria-hidden="true" />
          <label className="sr-only" htmlFor="find-projects">
            {isDemos ? "Find a demo" : "Find a project"}
          </label>
          <input
            id="find-projects"
            maxLength={searchLimit}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={isDemos ? "Find a demo" : "Find a project"}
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
        {filters.map((group) => (
          <button
            key={group.id}
            type="button"
            aria-pressed={category === group.id}
            onClick={() => setCategory(group.id)}
          >
            {group.name}
          </button>
        ))}
      </fieldset>
      <div className={localPreviewStyles.filterSummary}>
        <select
          className={localPreviewStyles.condensedFilter}
          aria-label="Filter by project category"
          value={category}
          onChange={(event) =>
            setCategory(event.target.value as DirectoryFilters["category"])
          }
        >
          {filters.map(({ id, name }) => (
            <option value={id} key={id}>
              {name}
            </option>
          ))}
        </select>
        {(isDemos || search || category !== "all") && (
          <output className="block text-sm text-muted-foreground">
            {count
              ? `${count} ${isDemos ? "demo" : "project"}${count === 1 ? "" : "s"} found`
              : isDemos
                ? "No demos match your search."
                : "No projects match your search."}
          </output>
        )}
      </div>
      {count === 0 && (
        <button
          type="button"
          className={styles.projectLink}
          onClick={() => {
            setDirectoryFilters({ category: "all", query: "" });
            input.current?.focus();
          }}
        >
          Clear search and filters <X aria-hidden="true" size={16} />
        </button>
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
          className={
            isDemos
              ? `${localPreviewStyles.category} ${localPreviewStyles.demoGroup}`
              : localPreviewStyles.category
          }
          aria-labelledby={`category-${group.id}`}
          key={group.id}
        >
          <h2 id={`category-${group.id}`}>{group.name}</h2>
          {isDemos ? (
            <ul className={localPreviewStyles.demos}>
              {[...group.previews, ...group.index].map((project) => (
                <li key={project.slug}>
                  <Link
                    href={`${projectCasePath(project.slug)}/demo${suffix}`}
                    prefetch={false}
                  >
                    {"image" in project && (
                      <Image
                        src={`/work-previews/${project.image}`}
                        width={project.imageSize[0]}
                        height={project.imageSize[1]}
                        sizes="112px"
                        alt=""
                      />
                    )}
                    <span>
                      <strong>{project.name}</strong>
                      <small>{titles[project.slug]}</small>
                    </span>
                    <ArrowRight aria-hidden="true" size={18} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <>
              {group.previews.length > 0 && (
                <div className={styles.workGrid}>
                  {group.previews.map((project) => preview(project))}
                </div>
              )}
              {group.index.length > 0 && (
                <ul className={localPreviewStyles.index}>
                  {group.index.map((project) => (
                    <li key={project.slug} id={project.slug}>
                      <h3>{project.name}</h3>
                      <p>{project.summary}</p>
                      <div className={localPreviewStyles.actions}>
                        {projectActions(project.slug, project.name)}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </section>
      ))}
    </main>
  );
}

export { ProjectsSection };
