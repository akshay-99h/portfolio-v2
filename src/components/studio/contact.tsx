"use client";

import gsap from "gsap";
import { LoaderCircle } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { CONTACT_LIMITS, isContactEmail } from "@/lib/contact";
import { BASICS } from "@/lib/data/resume";
import { BRIEF_KEY, ENGAGEMENTS } from "./content";
import { LineArt } from "./line-art";
import pages from "./pages.module.css";
import { Sky } from "./sky";
import styles from "./studio.module.css";

const EMPTY = { name: "", email: "", message: "" };
type Field = keyof typeof EMPTY;

/** Each answer joins up more of the line. Sending turns it into a tick. */
export function Contact() {
  const [values, setValues] = useState(EMPTY);
  const [status, setStatus] = useState<"idle" | "loading" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  const dawn = useRef(0);

  // Carry over what the visitor wrote on the landing page.
  useEffect(() => {
    try {
      const brief = sessionStorage.getItem(BRIEF_KEY);
      if (!brief) return;
      sessionStorage.removeItem(BRIEF_KEY);
      setValues((before) => ({ ...before, message: brief }));
    } catch {
      // The form works without browser storage.
    }
  }, []);

  const sent = status === "sent";
  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tween = gsap.to(dawn, {
      current: sent ? 0.8 : 0,
      duration: still ? 0 : 2.4,
      ease: "power2.inOut",
    });
    return () => {
      tween.kill();
    };
  }, [sent]);

  const done = [
    values.message.trim() !== "",
    values.name.trim() !== "",
    isContactEmail(values.email.trim()),
  ].filter(Boolean).length;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "loading") return;
    setError(null);

    if (!values.name || !values.email || !values.message) {
      setError("Fill in all three fields to send your message.");
      return;
    }
    if (!isContactEmail(values.email.trim())) {
      setError("Enter an email address we can reply to.");
      return;
    }

    setStatus("loading");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        throw new Error(data.error ?? "Your message was not sent. Try again.");
      }
      setStatus("sent");
      setValues(EMPTY);
    } catch (cause) {
      setStatus("idle");
      setError(
        cause instanceof Error
          ? cause.message
          : "Your message was not sent. Try again.",
      );
    }
  }

  function change(field: Field, value: string) {
    setValues((before) => ({ ...before, [field]: value }));
    if (status === "sent") setStatus("idle");
    setError(null);
  }

  const busy = status === "loading";

  return (
    <main id="main">
      <div className={styles.night} data-night="solid">
        <Sky dawn={dawn} />
        <div className={`${styles.shell} ${pages.contact}`}>
          <div className={pages.contactIntro}>
            <h1>Tell us what you want to launch</h1>
            <p>
              A few rough sentences are enough. We reply within two working
              days.
            </p>
            <div className={pages.contactArt}>
              <LineArt
                name="message"
                then="tick"
                joined={sent ? 1 : 0.1 + done * 0.3}
                finished={sent}
              />
            </div>
            <p className={pages.direct}>
              Prefer email?{" "}
              <a href={`mailto:${BASICS.contact.email}`}>
                {BASICS.contact.email}
              </a>
            </p>
          </div>

          <form
            className={pages.form}
            aria-label="Start a project"
            aria-busy={busy}
            onSubmit={submit}
          >
            <label>
              What are you trying to launch?
              <textarea
                name="message"
                rows={5}
                required
                disabled={busy}
                maxLength={CONTACT_LIMITS.message}
                placeholder="An app that helps…"
                value={values.message}
                onChange={(event) => change("message", event.target.value)}
              />
            </label>
            <label>
              Your name
              <input
                name="name"
                autoComplete="name"
                required
                disabled={busy}
                maxLength={CONTACT_LIMITS.name}
                value={values.name}
                onChange={(event) => change("name", event.target.value)}
              />
            </label>
            <label>
              Your email
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                disabled={busy}
                maxLength={CONTACT_LIMITS.email}
                value={values.email}
                onChange={(event) => change("email", event.target.value)}
              />
            </label>
            {error ? (
              <p role="alert" className={pages.error}>
                {error}
              </p>
            ) : null}
            <output className={sent ? pages.sent : styles.hidden}>
              {sent ? "Message sent. We’ll reply within two working days." : ""}
            </output>
            <button type="submit" className={styles.primary} disabled={busy}>
              {busy ? (
                <>
                  <LoaderCircle
                    className="mr-2 size-5 motion-safe:animate-spin"
                    aria-hidden="true"
                  />
                  Sending…
                </>
              ) : (
                "Send message"
              )}
            </button>
          </form>
        </div>
      </div>
      <section className={`${styles.shell} ${pages.ways}`}>
        <h2>Choose how we work together</h2>
        <dl>
          {ENGAGEMENTS.map(([name, text]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  );
}
