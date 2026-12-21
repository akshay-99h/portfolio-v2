"use client";

import { ArrowLeft, ArrowUpRight, Menu, SunMoon, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

import { CubeMark } from "@/components/layout/brand-wordmark";
import { ThemeSelection } from "@/components/layout/theme-toggle";
import { useStudioSettings } from "@/components/providers/studio-settings-provider";

import styles from "./header.module.css";

function Header({
  immersive = false,
  embedded = false,
  home = "/",
}: {
  immersive?: boolean;
  embedded?: boolean;
  home?: "/" | "/security";
}) {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();
  const { themesOpen, openThemes, closeThemes } = useStudioSettings();
  const menuId = useId();
  const navigation = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: Close the menu after browser history navigation.
  useEffect(() => setIsOpen(false), [pathname]);

  useEffect(() => {
    if (!isOpen && !themesOpen) return;

    function dismissOnPointer(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !navigation.current?.contains(event.target) &&
        !(
          event.target instanceof Element &&
          event.target.closest('[aria-controls="studio-themes"]')
        )
      ) {
        setIsOpen(false);
        if (themesOpen) closeThemes(false);
      }
    }

    function dismissOnEscape(event: KeyboardEvent) {
      if (!isOpen || event.key !== "Escape" || event.defaultPrevented) return;
      setIsOpen(false);
      menuButton.current?.focus();
    }

    document.addEventListener("pointerdown", dismissOnPointer);
    document.addEventListener("keydown", dismissOnEscape);

    return () => {
      document.removeEventListener("pointerdown", dismissOnPointer);
      document.removeEventListener("keydown", dismissOnEscape);
    };
  }, [closeThemes, isOpen, themesOpen]);

  // The demo page supplies site navigation. Keep the in-world theme menu
  // and its outside-click handling available inside the player.
  if (embedded) {
    return themesOpen ? (
      <aside ref={navigation} className={styles.playerSettings}>
        <ThemeSelection />
      </aside>
    ) : null;
  }

  return (
    <header className={styles.header} data-immersive={immersive}>
      <div className={styles.inner}>
        <Link
          href={home}
          className={styles.brand}
          aria-label={immersive ? "Back to portfolio" : "AKXOST home"}
          onClick={() => setIsOpen(false)}
        >
          {immersive ? (
            <>
              <ArrowLeft size={17} aria-hidden="true" /> Portfolio
            </>
          ) : (
            <>
              <CubeMark className={styles.mark} />
              <span>AKXOST</span>
            </>
          )}
        </Link>

        <nav className={styles.nav} aria-label="Main" ref={navigation}>
          <Link
            href="/projects"
            className={styles.work}
            aria-current={pathname.startsWith("/projects") ? "page" : undefined}
            data-no-transition="true"
            onClick={() => setIsOpen(false)}
          >
            Work
          </Link>
          <Link
            href={home === "/security" ? "/security/contact" : "/contact"}
            className={styles.contact}
            aria-current={pathname === "/contact" ? "page" : undefined}
            data-no-transition="true"
            onClick={() => setIsOpen(false)}
          >
            Contact <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
          <button
            ref={menuButton}
            type="button"
            className={styles.menuButton}
            aria-label={isOpen ? "Close navigation" : "Open navigation"}
            aria-controls={menuId}
            aria-expanded={isOpen}
            onClick={() => {
              if (themesOpen) closeThemes(false);
              setIsOpen((open) => !open);
            }}
          >
            {isOpen ? (
              <X size={18} aria-hidden="true" />
            ) : (
              <Menu size={18} aria-hidden="true" />
            )}
          </button>

          <div
            id={menuId}
            className={styles.panel}
            hidden={!isOpen}
            data-lenis-prevent
          >
            <Link
              href="/demos"
              aria-current={pathname === "/demos" ? "page" : undefined}
              onClick={() => setIsOpen(false)}
            >
              Demos
            </Link>
            <Link
              href="/about"
              aria-current={pathname === "/about" ? "page" : undefined}
              onClick={() => setIsOpen(false)}
            >
              About
            </Link>
            <Link href="/security" onClick={() => setIsOpen(false)}>
              Security &amp; Cloud
            </Link>
            <Link
              href="/blog"
              aria-current={pathname.startsWith("/blog") ? "page" : undefined}
              onClick={() => setIsOpen(false)}
            >
              Writing
            </Link>
            {/* biome-ignore lint/a11y/useValidAnchor: The native hash link opens the in-world Arcade and closes this menu. */}
            <a href="/world#arcade" onClick={() => setIsOpen(false)}>
              Arcade
            </a>
            <button
              className={styles.themesButton}
              type="button"
              aria-controls="studio-themes"
              aria-expanded={themesOpen}
              onClick={(event) => {
                setIsOpen(false);
                openThemes(event.currentTarget, () => setIsOpen(true));
              }}
            >
              <SunMoon size={17} aria-hidden="true" /> Themes
            </button>
          </div>
          <ThemeSelection />
        </nav>
      </div>
    </header>
  );
}

export { Header };
