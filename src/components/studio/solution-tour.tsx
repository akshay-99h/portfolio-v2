"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { projectCasePath } from "@/lib/data/project-case-path";
import { STUDIOS } from "@/lib/studios";
import { SOLUTION_AREAS } from "./content";
import { LineMorph } from "./line-morph";
import pages from "./pages.module.css";
import styles from "./studio.module.css";
import { product } from "./work";

/** The drawing follows whichever solution is in the middle of the screen. */
export function SolutionTour() {
  const list = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const sections = [...(list.current?.children ?? [])];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries)
          if (isIntersecting) setCurrent(sections.indexOf(target));
      },
      { rootMargin: "-55% 0px -44% 0px" },
    );
    for (const section of sections) observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <div className={`${styles.shell} ${pages.tour}`}>
      <div className={pages.tourArt}>
        <LineMorph name={SOLUTION_AREAS[current].shape} />
      </div>
      <div ref={list}>
        {SOLUTION_AREAS.map(({ title, text, gets, proof, ...area }) => (
          <section key={title} className={pages.area}>
            <h2>{title}</h2>
            <p>{text}</p>
            <ul>
              {gets.map((item) => (
                <li key={item}>
                  <Check size={18} aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
            <p className={pages.areaProof}>
              See it in{" "}
              {proof.map((slug, index) => (
                <span key={slug}>
                  {index > 0 ? " and " : null}
                  <Link href={projectCasePath(slug)}>
                    {product(slug)?.name}
                  </Link>
                </span>
              ))}
              {"studio" in area
                ? STUDIOS.filter(({ id }) => id === area.studio).map(
                    ({ id, name, href }) => (
                      <a key={id} href={href}>
                        {name}, our games studio
                      </a>
                    ),
                  )
                : null}
            </p>
          </section>
        ))}
      </div>
    </div>
  );
}
