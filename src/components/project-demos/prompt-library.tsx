"use client";

import { ArrowLeft, ArrowRight, Bookmark, Check, Search } from "lucide-react";
import { useState } from "react";
import s from "./prompt-library.module.css";
import { type Library, promptList, promptTopics } from "./prompts";

const names = {
  verve: "Verve",
  voxa: "Voxa",
  flair: "Flair",
  relume: "Relume",
};
export function PromptLibrarySample({ library }: { library: Library }) {
  const topics = promptTopics(library);
  const [topic, choose] = useState("");
  const [search, filter] = useState("");
  const [saved, save] = useState<string[]>([]);
  const [onlySaved, toggle] = useState(false);
  const [index, seek] = useState(0);
  const [more, reveal] = useState(false);
  const [drafts, write] = useState<Record<string, string>>({});
  const matches = promptList(
    library,
    topic,
    search,
    onlySaved ? saved : null,
    drafts,
  );
  const active = Math.max(0, Math.min(index, matches.length - 1));
  const [category, text, followUp] = matches[active] ?? [];
  const selected = saved.includes(text);
  const composed = drafts[text] ?? text;
  function go(i: number) {
    seek(i);
    reveal(false);
  }
  function showSaved(enabled: boolean) {
    toggle(enabled);
    choose("");
    filter("");
    go(0);
  }
  return (
    <section
      className={s.library}
      data-library={library}
      aria-label={names[library]}
    >
      <header className={s.row}>
        <h2>
          {names[library]}
          {library === "relume" && <span> / Spark</span>}
        </h2>
        <button
          type="button"
          onClick={() => showSaved(!onlySaved)}
          aria-pressed={onlySaved}
        >
          <Bookmark size={16} aria-hidden />
          {onlySaved ? "Browse all" : `Saved (${saved.length})`}
        </button>
      </header>
      <div className={s.controls}>
        <select
          aria-label={library === "flair" ? "Setting" : "Topic"}
          value={topic}
          onChange={(e) => {
            choose(e.target.value);
            go(0);
          }}
        >
          <option value="">
            {library === "flair" ? "All settings" : "All topics"}
          </option>
          {topics.map((label) => (
            <option key={label}>{label}</option>
          ))}
        </select>
        <label>
          <Search size={17} aria-hidden />
          <input
            type="search"
            aria-label="Search prompts"
            value={search}
            placeholder="Search by topic or phrase"
            onChange={(e) => {
              filter(e.target.value);
              go(0);
            }}
          />
        </label>
      </div>
      {!matches.length ? (
        <div className={s.stage}>
          <p>
            {onlySaved && !saved.length
              ? "Save a prompt to find it here."
              : "No matching prompts."}
          </p>
          <button type="button" onClick={() => showSaved(false)}>
            Browse all prompts
          </button>
        </div>
      ) : (
        <>
          <div className={s.stage}>
            <div className={s.row}>
              <strong aria-live="polite">
                {category}
                {library === "relume" &&
                  (more ? " · Partner’s turn" : " · Your turn")}
              </strong>
              <span>
                {active + 1} / {matches.length}
              </span>
            </div>
            {library === "voxa" ? (
              <label className={s.composer}>
                Your version{selected && " · Unsave to edit"}
                <textarea
                  rows={3}
                  maxLength={180}
                  readOnly={selected}
                  value={composed}
                  onChange={(e) => write({ ...drafts, [text]: e.target.value })}
                />
                <span>{composed.length} / 180</span>
              </label>
            ) : (
              <p aria-live="polite">{text}</p>
            )}
            {followUp && (
              <div>
                <button
                  type="button"
                  aria-expanded={more}
                  onClick={() => reveal(!more)}
                >
                  {more ? "Hide follow-up" : "Reveal follow-up"}
                </button>
                {more && <p className={s.follow}>{followUp}</p>}
              </div>
            )}
            {library === "relume" && (
              <button type="button" onClick={() => reveal(!more)}>
                {more ? "Pass back" : "Pass to your partner"}
              </button>
            )}
            {library === "voxa" && !selected && composed !== text && (
              <button
                type="button"
                onClick={() => write({ ...drafts, [text]: text })}
              >
                Restore original
              </button>
            )}
          </div>
          <div className={s.row}>
            <button
              type="button"
              aria-label="Previous prompt"
              disabled={matches.length < 2}
              onClick={() => go((active + matches.length - 1) % matches.length)}
            >
              <ArrowLeft size={19} />
            </button>
            <button
              className={s.save}
              type="button"
              aria-pressed={selected}
              disabled={!selected && !composed.trim()}
              onClick={() => {
                save(
                  selected
                    ? saved.filter((value) => value !== text)
                    : [...saved, text],
                );
                if (onlySaved)
                  go(Math.max(0, Math.min(active, matches.length - 2)));
              }}
            >
              {selected ? (
                <Check size={17} aria-hidden />
              ) : (
                <Bookmark size={17} aria-hidden />
              )}
              {selected
                ? "Unsave"
                : library === "voxa"
                  ? "Save version"
                  : "Save"}
            </button>
            <button
              type="button"
              aria-label="Next prompt"
              disabled={matches.length < 2}
              onClick={() => go((active + 1) % matches.length)}
            >
              <ArrowRight size={19} />
            </button>
          </div>
        </>
      )}
    </section>
  );
}
