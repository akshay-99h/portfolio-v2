"use client";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import {
  type Entry,
  limit,
  type Profile,
  reorder,
  restoreProfile,
  sample,
  validAddress,
} from "./model";
import s from "./profile.module.css";

const key = "akxost.link-awesome.demo.v1";
const empty: Entry = { id: "", label: "", address: "" };

export function LinkProfileSample() {
  const [profile, setProfile] = useState(sample);
  const [editing, edit] = useState<Entry | null>(null);
  const [selected, select] = useState("");
  const [notice, announce] = useState("");
  const { links } = profile;
  const destination = links.find((item) => item.id === selected);
  useEffect(() => {
    try {
      const saved = restoreProfile(localStorage.getItem(key));
      if (saved) {
        setProfile(saved);
        announce("Draft restored from this browser.");
      }
    } catch {
      announce("Storage is unavailable. You can still edit this preview.");
    }
  }, []);
  function update(change: Partial<Profile>) {
    setProfile({ ...profile, ...change });
    announce("Unsaved changes");
  }
  function store(reset = false) {
    if (reset) {
      setProfile(sample);
      select("");
      edit(null);
    }
    try {
      if (reset) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(profile));
      announce(
        reset
          ? "Sample restored. Local draft cleared."
          : "Draft saved in this browser.",
      );
    } catch {
      announce(
        reset
          ? "Sample restored. The previous draft could not be cleared."
          : "This browser could not save the draft.",
      );
    }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editing || !editing.label.trim() || !validAddress(editing.address)) {
      announce("Use a label and a valid http, https or mailto address.");
      return;
    }
    const item = {
      id: editing.id || crypto.randomUUID(),
      label: editing.label.trim(),
      address: editing.address.trim(),
    };
    if (!editing.id && links.length >= limit) return;
    update({
      links: editing.id
        ? links.map((entry) => (entry.id === item.id ? item : entry))
        : [...links, item],
    });
    edit(null);
    select(item.id);
  }
  const form = editing && (
    <form onSubmit={submit} className={s.form}>
      <label>
        Link label
        <input
          required
          maxLength={56}
          value={editing.label}
          onChange={(e) => edit({ ...editing, label: e.target.value })}
        />
      </label>
      <label>
        Address
        <input
          required
          inputMode="url"
          maxLength={300}
          placeholder="https://example.org"
          value={editing.address}
          onChange={(e) => edit({ ...editing, address: e.target.value })}
        />
      </label>
      <div className={s.actions}>
        <button type="submit" className={s.primary}>
          {editing.id ? "Apply changes" : "Add to profile"}
        </button>
        <button
          type="button"
          onClick={() => {
            edit(null);
            announce("");
          }}
        >
          Cancel
        </button>
      </div>
    </form>
  );
  return (
    <section aria-label="Link Awesome" className={s.board}>
      <div className={s.editor}>
        <h2>Edit profile</h2>
        <label>
          Display name
          <input
            maxLength={56}
            value={profile.name}
            onChange={(e) => update({ name: e.target.value })}
          />
        </label>
        <label>
          Bio
          <textarea
            rows={2}
            maxLength={160}
            value={profile.bio}
            onChange={(e) => update({ bio: e.target.value })}
          />
        </label>
        <ol>
          {links.map((item, i) => (
            <li key={item.id}>
              {editing?.id === item.id ? (
                form
              ) : (
                <div className={s.row}>
                  <button
                    type="button"
                    className={s.edit}
                    disabled={!!editing}
                    aria-label={`Edit ${item.label}`}
                    onClick={() => edit(item)}
                  >
                    {item.label} <Pencil size={15} aria-hidden />
                  </button>
                  <div className={s.actions}>
                    <button
                      type="button"
                      aria-label={`Move ${item.label} up`}
                      disabled={i === 0 || !!editing}
                      onClick={() => update({ links: reorder(links, i, -1) })}
                    >
                      <ArrowUp size={17} />
                    </button>
                    <button
                      type="button"
                      aria-label={`Move ${item.label} down`}
                      disabled={i === links.length - 1 || !!editing}
                      onClick={() => update({ links: reorder(links, i, 1) })}
                    >
                      <ArrowDown size={17} />
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${item.label}`}
                      disabled={!!editing}
                      onClick={() =>
                        update({
                          links: links.filter((link) => link.id !== item.id),
                        })
                      }
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ol>
        {editing?.id === ""
          ? form
          : !editing && (
              <div className={s.actions}>
                <button
                  type="button"
                  disabled={links.length >= limit}
                  onClick={() => edit(empty)}
                >
                  <Plus size={16} aria-hidden />{" "}
                  {links.length >= limit ? "10 link limit" : "Add link"}
                </button>
                <button
                  type="button"
                  className={s.primary}
                  onClick={() => store()}
                >
                  Save draft
                </button>
              </div>
            )}
        <output>{notice}</output>
      </div>
      <div className={s.preview} data-dark={profile.dark}>
        <div className={s.row}>
          <h2>Live preview</h2>
          <select
            aria-label="Theme"
            value={profile.dark ? "dark" : "light"}
            onChange={(e) => update({ dark: e.target.value === "dark" })}
          >
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </div>
        <section aria-label="Profile preview">
          <span aria-hidden>
            {profile.name.trim().slice(0, 1).toUpperCase() || "M"}
          </span>
          <h3>{profile.name.trim() || "Your name"}</h3>
          <p>{profile.bio}</p>
          {links.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={selected === item.id}
              onClick={() => select(item.id)}
            >
              {item.label}
              <ArrowUpRight size={17} />
            </button>
          ))}
          {!links.length && <p>Add a link to see it here.</p>}
          <output>{destination?.address}</output>
        </section>
      </div>
      <button type="button" className={s.reset} onClick={() => store(true)}>
        <RotateCcw size={15} aria-hidden />
        Reset demo
      </button>
    </section>
  );
}
