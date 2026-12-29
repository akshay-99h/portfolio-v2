"use client";

import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { CONTACT_LIMITS } from "@/lib/contact";
import { BRIEF_KEY } from "./content";
import styles from "./studio.module.css";

export function StartForm() {
  const router = useRouter();

  function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const brief = new FormData(event.currentTarget).get("brief");
    try {
      if (typeof brief === "string" && brief.trim())
        sessionStorage.setItem(BRIEF_KEY, brief.trim());
    } catch {
      // The contact form still opens when browser storage is disabled.
    }
    router.push("/contact");
  }

  return (
    <form className={styles.start} onSubmit={start}>
      <label htmlFor="brief">What are you trying to launch?</label>
      <textarea
        id="brief"
        name="brief"
        rows={2}
        maxLength={CONTACT_LIMITS.message}
        placeholder="An app that helps…"
      />
      <button type="submit" className={styles.primary}>
        Continue to contact details
      </button>
    </form>
  );
}
