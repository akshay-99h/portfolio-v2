import { ArrowUpRight, Plus } from "lucide-react";
import Link from "next/link";

import { CLIENT_CAPABILITY_GROUPS, STACK_GROUPS } from "@/lib/data/tech-stack";

export function TechStackSection() {
  return (
    <main className="mx-auto max-w-[1240px] px-5 pb-20 pt-14 sm:px-8 sm:pt-20">
      <h1 className="editorial-title">What I build</h1>
      <p className="mt-5 max-w-[50ch] text-base leading-relaxed text-muted-foreground sm:text-lg">
        The systems I work on and the tools I usually build them with.
      </p>

      <section
        aria-label="Capabilities"
        className="mt-10 divide-y divide-border border-t-2 border-foreground"
      >
        {CLIENT_CAPABILITY_GROUPS.map((group) => (
          <details key={group.name} className="tech-disclosure" data-reveal>
            <summary>
              <span>{group.name}</span>
              <Plus aria-hidden="true" size={20} />
            </summary>
            <p className="pb-3 text-sm text-muted-foreground sm:text-base">
              {group.summary}
            </p>
            <ul className="list-disc space-y-1 pb-6 pl-5 text-sm leading-relaxed">
              {group.examples.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </details>
        ))}
      </section>

      <section aria-labelledby="stack-title" className="mt-14" data-reveal>
        <h2 id="stack-title" className="editorial-article-title">
          Toolkit
        </h2>
        <div className="mt-5 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
          {STACK_GROUPS.map((group) => (
            <div key={group.name} className="border-t border-border pt-4">
              <h3 className="font-bold">{group.name}</h3>
              <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
                {group.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <Link
        className="gesture-link mt-10 inline-flex min-h-11 items-center gap-2 border border-signal px-3 text-sm font-semibold text-signal hover:bg-accent"
        href="/projects"
      >
        See work <ArrowUpRight aria-hidden="true" size={17} />
      </Link>
    </main>
  );
}
