import type { Metadata } from "next";
import Link from "next/link";

import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { BASICS, EXPERIENCE, PORTFOLIO_META } from "@/lib/data/resume";

const DESCRIPTION =
  "AKXOST is a product studio in New Delhi that takes web products, mobile apps and internal tools from first version to launch.";

export const metadata: Metadata = {
  title: "About",
  description: DESCRIPTION,
  alternates: { canonical: "/about" },
  openGraph: {
    title: "About — Akxost",
    description: DESCRIPTION,
    url: "/about",
  },
};

export default function AboutPage() {
  return (
    <div className="relative min-h-screen text-foreground">
      <Header />
      <main className="px-4 pt-16 pb-14 sm:px-6 sm:pt-24 sm:pb-18">
        <div className="mx-auto w-full max-w-[1320px]">
          <div className="max-w-4xl">
            <h1 className="editorial-title">About AKXOST</h1>
            <div className="mt-6 max-w-md border-t-2 border-foreground" />
            <p className="section-copy mt-6 max-w-xl text-sm sm:text-base">
              {BASICS.summary}
            </p>
          </div>
          <div className="mt-12 grid border border-border sm:grid-cols-2 lg:mt-16 lg:grid-cols-3">
            <div className="border-b border-border p-5 sm:border-r lg:border-b-0">
              <p className="dim-label text-[0.6rem]">Studio</p>
              <p className="mt-2 text-sm font-medium">{BASICS.name}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {BASICS.title}
              </p>
            </div>
            <div className="border-b border-border p-5 lg:border-r lg:border-b-0">
              <p className="dim-label text-[0.6rem]">Location</p>
              <p className="mt-2 text-sm font-medium">{BASICS.location}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                IST · UTC+5:30
              </p>
            </div>
            <div className="border-b border-border p-5 sm:border-r sm:border-b-0">
              <p className="dim-label text-[0.6rem]">Availability</p>
              <p className="mt-2 text-sm leading-6 text-foreground/85">
                {PORTFOLIO_META.availability}
              </p>
            </div>
          </div>
          <div className="mt-16 lg:mt-24">
            <article
              data-reveal
              className="grid gap-x-10 gap-y-6 border-t border-border py-10 lg:grid-cols-[minmax(0,34rem)_1fr] lg:py-14"
            >
              <div>
                <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-[1.7rem]">
                  The practice
                </h2>
                <p className="mt-4 max-w-[44ch] text-sm leading-7 text-muted-foreground">
                  {EXPERIENCE.summary}
                </p>
              </div>
              <div className="self-start lg:w-full lg:max-w-md lg:justify-self-end">
                <p className="dim-label border-b border-border pb-2.5 text-[0.6rem]">
                  On record
                </p>
                <ul>
                  {EXPERIENCE.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-baseline gap-4 border-b border-border/60 py-2.5"
                    >
                      <span className="text-sm text-foreground/85">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
            <article
              data-reveal
              className="grid gap-x-10 gap-y-6 border-t border-border py-10 lg:grid-cols-[minmax(0,34rem)_1fr] lg:py-14"
            >
              <div>
                <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-[1.7rem]">
                  How engagements run
                </h2>
                <p className="mt-4 max-w-[44ch] text-sm leading-7 text-muted-foreground">
                  Best fit when a founder wants one team to take a product from
                  idea to launch, and to keep improving it once customers
                  arrive.
                </p>
              </div>
              <div className="self-start lg:w-full lg:max-w-md lg:justify-self-end">
                <p className="dim-label border-b border-border pb-2.5 text-[0.6rem]">
                  Preferred work
                </p>
                <ul>
                  {PORTFOLIO_META.preferredWork.map((item) => (
                    <li
                      key={item}
                      className="flex items-baseline gap-4 border-b border-border/60 py-2.5"
                    >
                      <span className="text-sm text-foreground/85">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
            <div className="rule-x" />
          </div>
          <div className="pt-20 sm:pt-28">
            <div className="rule-x reg-tick" />
            <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-8 pt-10">
              <h2 className="display-section max-w-xl">
                Tell us what you are trying to launch.
              </h2>
              <div className="flex flex-wrap gap-3 pb-1">
                <Button asChild>
                  <Link href="/contact">Start a project</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/projects">View work</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
