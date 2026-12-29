"use client";

import { Check, Plus } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { DEMOS_URL } from "@/lib/seo";
import { SOLUTIONS } from "./content";
import styles from "./studio.module.css";

const EASE = [0.23, 1, 0.32, 1] as const;

export function Solutions() {
  const [open, setOpen] = useState(0);
  const still = useReducedMotion();
  const { proof } = SOLUTIONS[open];
  const duration = still ? 0 : 0.42;

  return (
    <section
      className={`${styles.shell} ${styles.solutions}`}
      id="solutions"
      aria-labelledby="solutions-title"
    >
      <h2 id="solutions-title">Start with the problem you have</h2>
      <div className={styles.solutionGrid}>
        <div>
          {SOLUTIONS.map((solution, index) => {
            const active = index === open;
            return (
              <div key={solution.problem} className={styles.problem}>
                <h3>
                  <button
                    type="button"
                    id={`problem-${index}`}
                    aria-expanded={active}
                    aria-controls={`answer-${index}`}
                    onClick={() => setOpen(index)}
                  >
                    {solution.problem}
                    <motion.span
                      aria-hidden="true"
                      animate={{ rotate: active ? 45 : 0 }}
                      transition={{ duration, ease: EASE }}
                    >
                      <Plus size={24} strokeWidth={1.6} />
                    </motion.span>
                  </button>
                </h3>
                <motion.section
                  id={`answer-${index}`}
                  aria-labelledby={`problem-${index}`}
                  className={styles.answer}
                  inert={!active}
                  initial={false}
                  animate={{
                    height: active ? "auto" : 0,
                    opacity: active ? 1 : 0,
                  }}
                  transition={{ duration, ease: EASE }}
                >
                  <div>
                    <p>{solution.answer}</p>
                    <ul>
                      {solution.gets.map((item) => (
                        <li key={item}>
                          <Check size={18} aria-hidden="true" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </motion.section>
              </div>
            );
          })}
        </div>
        <div className={styles.proof}>
          <div className={styles.proofImage}>
            <AnimatePresence initial={false}>
              <motion.div
                key={proof.slug}
                initial={still ? false : { clipPath: "inset(100% 0% 0% 0%)" }}
                animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
                exit={{ opacity: 0.999 }}
                transition={{ duration: still ? 0 : 0.7, ease: EASE }}
              >
                <Image
                  src={proof.image}
                  alt={proof.alt}
                  fill
                  sizes="(max-width: 900px) 92vw, 560px"
                />
              </motion.div>
            </AnimatePresence>
          </div>
          <p>
            We built <a href={`${DEMOS_URL}/${proof.slug}`}>{proof.name}</a>,
            which {proof.note}
          </p>
        </div>
      </div>
      <p className={styles.more}>
        <Link href="/solutions">See everything we can help with</Link>
      </p>
    </section>
  );
}
