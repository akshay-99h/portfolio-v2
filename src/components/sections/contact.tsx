"use client";

import { ArrowUpRight, Check, Copy, LoaderCircle } from "lucide-react";
import * as React from "react";

import { CONTACT_LIMITS, isContactEmail } from "@/lib/contact";
import { BASICS } from "@/lib/data/resume";
import styles from "./studio-pages.module.css";

const INITIAL_STATE = {
  name: "",
  email: "",
  message: "",
};

function ContactSection({
  portfolio = false,
  security = false,
}: {
  portfolio?: boolean;
  security?: boolean;
}) {
  const [formState, setFormState] = React.useState(INITIAL_STATE);
  const [status, setStatus] = React.useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [error, setError] = React.useState<string | null>(null);
  const [clipboard, setClipboard] = React.useState<
    "idle" | "copied" | "failed"
  >("idle");

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(BASICS.contact.email);
      setClipboard("copied");
    } catch {
      setClipboard("failed");
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "loading") return;
    setError(null);

    if (!formState.name || !formState.email || !formState.message) {
      setError("Fill out all fields.");
      return;
    }

    if (!isContactEmail(formState.email.trim())) {
      setError("Enter a valid email address.");
      return;
    }

    setStatus("loading");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formState),
      });

      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        throw new Error(data.error ?? "Something went wrong.");
      }

      setStatus("success");
      setFormState(INITIAL_STATE);
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Something went wrong.");
    }
  }

  function handleFieldChange(
    field: "name" | "email" | "message",
    value: string,
  ) {
    setFormState((prev) => ({ ...prev, [field]: value }));
    if (status !== "idle") setStatus("idle");
    if (error) setError(null);
  }

  return (
    <main
      id={portfolio ? "portfolio-main" : "contact"}
      className={`${styles.container} ${styles.contactLayout} ${portfolio ? styles.portfolioContact : ""}`}
    >
      <div className={styles.contactIntro}>
        <h1 className={styles.heading}>
          {security ? "Discuss your system." : "Let’s talk."}
        </h1>
        <p className={styles.lede}>
          {security
            ? "Tell me what you need to secure, deploy, or make easier to review."
            : "Tell me what you’re building and where you’d like help."}
        </p>
      </div>

      <form
        aria-busy={status === "loading"}
        aria-labelledby="contact-form-title"
        className={`${styles.form} space-y-4`}
        onSubmit={handleSubmit}
      >
        <h2 id="contact-form-title">Send a message</h2>
        <div className={styles.fields}>
          <label>
            <span>Name</span>
            <input
              autoComplete="name"
              disabled={status === "loading"}
              maxLength={CONTACT_LIMITS.name}
              required
              className={styles.field}
              placeholder="Your name"
              value={formState.name}
              onChange={(event) =>
                handleFieldChange("name", event.target.value)
              }
            />
          </label>
          <label>
            <span>Email</span>
            <input
              autoComplete="email"
              disabled={status === "loading"}
              maxLength={CONTACT_LIMITS.email}
              required
              className={styles.field}
              placeholder="you@email.com"
              type="email"
              value={formState.email}
              onChange={(event) =>
                handleFieldChange("email", event.target.value)
              }
            />
          </label>
        </div>

        <label>
          <span>Message</span>
          <textarea
            disabled={status === "loading"}
            maxLength={CONTACT_LIMITS.message}
            required
            className={styles.field}
            placeholder={
              security
                ? "What system or workflow are you working on?"
                : "What would you like to build?"
            }
            value={formState.message}
            onChange={(event) =>
              handleFieldChange("message", event.target.value)
            }
          />
        </label>

        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        {status === "success" ? (
          <output className="block text-sm text-signal">
            Message sent. I’ll reply within two working days.
          </output>
        ) : null}

        <button
          type="submit"
          disabled={status === "loading"}
          className={styles.submit}
        >
          {status === "loading" ? (
            <>
              <LoaderCircle
                className="size-4 motion-safe:animate-spin"
                aria-hidden="true"
              />{" "}
              Sending…
            </>
          ) : (
            <>
              Send message{" "}
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      <aside className={styles.direct} aria-labelledby="direct-contact-title">
        <h2 id="direct-contact-title">Reach me directly</h2>
        <div className="flex flex-wrap items-center gap-x-3">
          <a
            className={styles.directLink}
            href={`mailto:${BASICS.contact.email}`}
          >
            {BASICS.contact.email}
          </a>
          <button
            className={styles.copyEmail}
            type="button"
            onClick={copyEmail}
          >
            {clipboard === "copied" ? (
              <Check size={14} aria-hidden="true" />
            ) : (
              <Copy size={14} aria-hidden="true" />
            )}
            {clipboard === "copied" ? "Copied" : "Copy email"}
          </button>
        </div>
        <output
          className={clipboard === "failed" ? "block text-sm" : "sr-only"}
        >
          {clipboard === "copied"
            ? "Email address copied."
            : clipboard === "failed"
              ? "Select the email address above to copy it."
              : ""}
        </output>
        <div className="flex flex-wrap gap-x-5">
          <a className={styles.directLink} href={BASICS.contact.github}>
            GitHub <ArrowUpRight size={14} aria-hidden="true" />
          </a>
          <a className={styles.directLink} href={BASICS.contact.linkedin}>
            LinkedIn <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        </div>
        <p className="text-sm text-muted-foreground">{BASICS.location}</p>
      </aside>
    </main>
  );
}

export { ContactSection };
