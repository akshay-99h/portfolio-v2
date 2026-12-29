"use client";

import { ArrowRight, Search, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";

import {
  setDirectoryFilters,
  useDirectoryFilters,
} from "@/components/projects/directory-link";
import styles from "@/components/sections/studio-pages.module.css";
import {
  type DirectoryFilters,
  filterSuffix,
  matchProjects,
  searchLimit,
} from "@/lib/data/directory-filters";
import { projectCasePath } from "@/lib/data/project-case-path";
import type { DemoGroup } from "@/lib/data/work-directory";
import work from "./work.module.css";

export function DemoDirectory({ groups }: { groups: readonly DemoGroup[] }) {
  const { query, category } = useDirectoryFilters();
  const suffix = filterSuffix({ query, category });
  const setQuery = (query: string) => setDirectoryFilters({ query, category });
  const setCategory = (category: DirectoryFilters["category"]) =>
    setDirectoryFilters({ query, category });
  const input = useRef<HTMLInputElement>(null);
  const filters = [{ id: "all" as const, name: "All demos" }, ...groups];
  const matches = matchProjects(query);
  const results = groups
    .filter((group) => category === "all" || group.id === category)
    .map((group) => ({
      ...group,
      entries: group.entries.filter(
        (demo) =>
          !query ||
          matches([
            demo.name,
            demo.slug,
            demo.title,
            demo.keywords,
            group.name,
          ]),
      ),
    }))
    .filter((group) => group.entries.length);
  const count = results.reduce((sum, group) => sum + group.entries.length, 0);

  return (
    <main className={styles.container} data-directory="demos">
      <div className={styles.workToolbar}>
        <div>
          <h1 className={styles.heading}>Demos</h1>
          <p className={styles.lede}>
            Try a project or play a game right here. The demos use sample data.
          </p>
        </div>
        <div className={styles.search}>
          <Search size={18} aria-hidden="true" />
          <label className="sr-only" htmlFor="find-projects">
            Find a demo
          </label>
          <input
            id="find-projects"
            maxLength={searchLimit}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Find a demo"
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
      <fieldset className={work.filters}>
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
      <div className={work.filterSummary}>
        <select
          className={work.condensedFilter}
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

        <output
          className="block text-sm text-muted-foreground"
          aria-live="polite"
          aria-atomic="true"
        >
          {count
            ? `${count} demo${count === 1 ? "" : "s"} found`
            : "No demos match your search."}
        </output>
        {suffix && (
          <button
            type="button"
            className={styles.projectLink}
            onClick={() => {
              setDirectoryFilters({ category: "all", query: "" });
              input.current?.focus();
            }}
          >
            <X size={15} aria-hidden="true" />
            Clear filters
          </button>
        )}
      </div>
      {results.map((group) => (
        <section
          key={group.id}
          className={work.category}
          aria-labelledby={`category-${group.id}`}
        >
          <h2 id={`category-${group.id}`}>{group.name}</h2>
          <ul className={work.demos}>
            {group.entries.map((demo) => (
              <li key={demo.slug} id={demo.slug}>
                <Link
                  prefetch={false}
                  href={`${projectCasePath(demo.slug)}/demo${suffix}`}
                >
                  {demo.image && (
                    <Image
                      src={`/work-previews/${demo.image}`}
                      alt=""
                      width={160}
                      height={96}
                    />
                  )}
                  <span>
                    <strong>{demo.name}</strong>
                    <small>{demo.title}</small>
                  </span>
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
