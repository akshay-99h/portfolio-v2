"use client";

import { ChevronDown, Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CubeMark } from "@/components/layout/brand-wordmark";
import { STUDIOS } from "@/lib/studios";
import { NAV } from "./content";
import styles from "./studio.module.css";

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [day, setDay] = useState(false);
  const [solid, setSolid] = useState(false);
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const night = document.querySelector<HTMLElement>("[data-night]");
    if (!night) return;
    const update = () => {
      setDay(
        night.getBoundingClientRect().bottom <=
          (header.current?.offsetHeight ?? 72),
      );
      setSolid(night.dataset.night === "solid" && window.scrollY > 8);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [open]);

  return (
    <header
      ref={header}
      className={styles.header}
      data-day={day || undefined}
      data-solid={(solid && !day) || undefined}
    >
      <div className={`${styles.shell} ${styles.headerInner}`}>
        <Link href="/" className={styles.brand} aria-label="AKXOST home">
          <CubeMark className={styles.mark} />
          AKXOST
        </Link>
        <button
          type="button"
          className={styles.switch}
          popoverTarget="studios-menu"
          aria-label="Our other studios"
        >
          <ChevronDown size={20} aria-hidden="true" />
        </button>
        <div id="studios-menu" popover="auto" className={styles.studios}>
          <p>Our three studios</p>
          {STUDIOS.map(({ id, label, name, href }) => (
            <a
              key={id}
              href={href}
              aria-current={id === "akxost" ? "true" : undefined}
            >
              <strong>{label}</strong> {name}
            </a>
          ))}
        </div>
        <nav aria-label="Main" className={styles.nav}>
          {NAV.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href ? "page" : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
        <Link href="/contact" className={styles.headerAction}>
          Start a project
        </Link>
        <button
          ref={toggle}
          type="button"
          className={styles.menuButton}
          aria-expanded={open}
          aria-controls="site-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
      </div>
      <AnimatePresence>
        {open ? (
          <motion.nav
            id="site-menu"
            aria-label="Menu"
            className={styles.menu}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
          >
            {NAV.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                aria-current={pathname === href ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                {label}
              </Link>
            ))}
          </motion.nav>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
