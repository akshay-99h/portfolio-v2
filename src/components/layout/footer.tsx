import Link from "next/link";

import { BrandWordmark } from "@/components/layout/brand-wordmark";

const FOOTER_LINKS = [
  { href: "/about", label: "About" },
  { href: "/demos", label: "Demos" },
  { href: "/projects", label: "Work" },
  { href: "/security", label: "Security & Cloud" },
  { href: "/tech", label: "Tech" },
  { href: "/blog", label: "Writing" },
  { href: "/playground", label: "Playground" },
  { href: "/contact", label: "Contact" },
] as const;

function Footer() {
  return (
    <footer className="border-t border-border px-5 py-5 sm:px-8 sm:py-7">
      <div className="mx-auto flex max-w-[1176px] flex-wrap items-center justify-between gap-x-8 gap-y-2">
        <BrandWordmark className="text-xl" />
        <nav aria-label="Footer" className="flex flex-wrap gap-x-5">
          {FOOTER_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="inline-flex min-h-11 items-center text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}

export { Footer };
