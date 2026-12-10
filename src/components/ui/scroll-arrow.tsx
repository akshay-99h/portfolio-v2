"use client";

import { motion, useReducedMotion, type Variants } from "motion/react";
import type { ReactNode } from "react";

// The downward sweep adapts pqoqubbw's a-arrow-down registry icon.
const variants: Variants = {
  rest: { opacity: 1, y: 0 },
  sweep: {
    opacity: [0, 1],
    y: [-8, 0],
    transition: { duration: 0.34, ease: "easeOut" },
  },
};

export function ScrollArrowLink({
  className,
  children,
  href,
}: {
  className: string;
  href: string;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.a
      className={className}
      href={href}
      initial={false}
      animate="rest"
      whileHover={reduced ? undefined : "sweep"}
      whileFocus={reduced ? undefined : "sweep"}
    >
      {children}
      <svg
        aria-hidden="true"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <motion.path d="M12 4v15m-5-5 5 5 5-5" variants={variants} />
      </svg>
    </motion.a>
  );
}
