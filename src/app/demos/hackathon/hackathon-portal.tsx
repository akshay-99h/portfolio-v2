"use client";

import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  MapPin,
  Radio,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { type FormEvent, useEffect, useRef, useState } from "react";

import {
  AGENDA,
  type Application,
  type CircuitState,
  countdown,
  INITIAL_CIRCUIT,
  PRIZES,
  type Team,
  TRACKS,
} from "./circuit";
import styles from "./circuit.module.css";

const STORAGE_KEY = "akxost.open-circuit.v1";
const ROLES = ["Developer", "Designer", "Researcher", "Product", "Other"];
const PANELS = ["Application", "Team & idea", "Organizer"] as const;
type Panel = (typeof PANELS)[number];
type Update = (change: (state: CircuitState) => CircuitState) => void;

function readField(form: FormData, name: string) {
  return String(form.get(name) ?? "").trim();
}

function useCircuit() {
  const [data, setData] = useState(INITIAL_CIRCUIT);
  const [ready, setReady] = useState(false);
  const [stored, setStored] = useState(true);
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const next = JSON.parse(saved) as CircuitState;
        if (
          next &&
          Array.isArray(next.applications) &&
          Array.isArray(next.teams) &&
          Array.isArray(next.posts) &&
          Array.isArray(next.winners) &&
          next.winners.length === PRIZES.length
        ) {
          setData(next);
        }
      }
    } catch {
      setStored(false);
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      setStored(false);
    }
  }, [data, ready]);
  return { data, setData, ready, stored };
}

function Clock() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, []);
  const timer = countdown(now ?? Date.parse(AGENDA[0].date) - 1);
  return (
    <div className={styles.clock}>
      <div className={styles.clockLabel}>
        <Radio size={16} aria-hidden="true" /> {timer.label}
      </div>
      <dl>
        {timer.units.map(({ unit, value }) => (
          <div key={unit}>
            <dt>{unit}</dt>
            <dd>{now === null ? "––" : String(value).padStart(2, "0")}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function ApplicationForm({
  data,
  update,
  status,
  openTeam,
}: {
  data: CircuitState;
  update: Update;
  status: (message: string) => void;
  openTeam: () => void;
}) {
  const current = data.applications.find(
    (item) => item.id === data.participant,
  );
  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = readField(form, "name");
    const email = readField(form, "email").toLowerCase();
    const role = readField(form, "role");
    if (!name || !email || !ROLES.includes(role)) {
      status("Enter a name, sample email, and role.");
      return;
    }
    if (data.applications.some((item) => item.email === email)) {
      status("That sample email already has an application.");
      return;
    }
    const id = crypto.randomUUID();
    update((state) => ({
      ...state,
      participant: id,
      applications: [
        ...state.applications,
        { id, name, email, role, status: "Pending" },
      ],
    }));
    status("Application submitted. Open Organizer to review it.");
  }

  if (current) {
    return (
      <div className={styles.statePanel}>
        <p className={styles.flag}>{current.status}</p>
        <h3>{current.name}</h3>
        <p>
          {current.email} · {current.role}
        </p>
        {current.status === "Approved" && (
          <button className={styles.button} onClick={openTeam} type="button">
            Find your team <ArrowRight size={17} />
          </button>
        )}
        {current.status === "Pending" && (
          <p>Your application is in the review queue.</p>
        )}
        {current.status === "Declined" && (
          <p>The organizer declined this application.</p>
        )}
      </div>
    );
  }

  return (
    <form className={styles.form} onSubmit={apply}>
      <div className={styles.fieldRow}>
        <label>
          Name
          <input
            autoComplete="off"
            name="name"
            maxLength={60}
            placeholder="Alex Maker"
            required
          />
        </label>
        <label>
          Sample email
          <input
            autoComplete="off"
            name="email"
            maxLength={100}
            placeholder="alex@example.test"
            required
            type="email"
          />
        </label>
      </div>
      <label>
        Role
        <select name="role" required>
          <option value="">Choose your role</option>
          {ROLES.map((role) => (
            <option key={role}>{role}</option>
          ))}
        </select>
      </label>
      <button className={styles.button} type="submit">
        Submit application <ArrowRight size={17} />
      </button>
    </form>
  );
}

function TeamWorkspace({
  data,
  update,
  status,
}: {
  data: CircuitState;
  update: Update;
  status: (message: string) => void;
}) {
  const participant = data.applications.find(
    (item) => item.id === data.participant,
  );
  const team = data.teams.find(
    (item) => participant && item.members.includes(participant.id),
  );

  if (participant?.status !== "Approved") {
    return (
      <p className={styles.empty}>
        An approved application opens team formation. Submit a sample
        application and approve it in Organizer.
      </p>
    );
  }

  const participantId = participant.id;

  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = readField(new FormData(event.currentTarget), "team");
    if (!name) return;
    if (
      data.teams.some((item) => item.name.toLowerCase() === name.toLowerCase())
    ) {
      status("A team already has that name.");
      return;
    }
    const newTeam: Team = {
      id: crypto.randomUUID(),
      name,
      members: [participantId],
      track: 0,
      title: "",
      pitch: "",
      status: "Draft",
    };
    update((state) => ({ ...state, teams: [...state.teams, newTeam] }));
    status(`${name} is ready. Pick a track and write a pitch.`);
  }

  function join(target: Team) {
    if (target.members.length >= 4) return;
    update((state) => ({
      ...state,
      teams: state.teams.map((item) =>
        item.id === target.id
          ? { ...item, members: [...item.members, participantId] }
          : item,
      ),
    }));
    status(`You joined ${target.name}.`);
  }

  function leave(current: Team) {
    if (
      current.status !== "Draft" ||
      (current.members.length < 2 && current.pitch)
    ) {
      status(
        "Submitted teams and solo drafts with a pitch stay in the workspace.",
      );
      return;
    }
    update((state) => ({
      ...state,
      teams: state.teams.flatMap((item) =>
        item.id !== current.id
          ? [item]
          : item.members.length > 1
            ? [
                {
                  ...item,
                  members: item.members.filter((id) => id !== participantId),
                },
              ]
            : [],
      ),
    }));
    status(`You left ${current.name}.`);
  }

  function saveIdea(event: FormEvent<HTMLFormElement>, current: Team) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const button = (event.nativeEvent as SubmitEvent).submitter;
    const submit = button?.getAttribute("value") === "submit";
    const title = readField(form, "title");
    const pitch = readField(form, "pitch");
    const track = Number(readField(form, "track"));
    if (submit && (!title || !pitch)) {
      status("Add a title and pitch before submitting your idea.");
      return;
    }
    if (!Number.isInteger(track) || !TRACKS[track]) return;
    update((state) => ({
      ...state,
      teams: state.teams.map((item) =>
        item.id === current.id
          ? {
              ...item,
              track,
              title,
              pitch,
              status: submit ? "Submitted" : "Draft",
            }
          : item,
      ),
    }));
    status(submit ? "Idea submitted for judging." : "Draft saved.");
  }

  if (!team) {
    return (
      <div className={styles.teamOptions}>
        <form className={styles.form} onSubmit={create}>
          <label>
            New team name
            <input
              name="team"
              required
              maxLength={48}
              placeholder="Team name"
            />
          </label>
          <button className={styles.button} type="submit">
            Create a team
          </button>
        </form>
        <div>
          <h3>Open teams</h3>
          <ul className={styles.records}>
            {data.teams
              .filter((item) => item.members.length < 4 && !data.published)
              .map((item) => (
                <li key={item.id}>
                  <div>
                    <strong>{item.name}</strong>
                    <small>
                      {item.members.length}/4 members ·{" "}
                      {TRACKS[item.track]?.name}
                    </small>
                  </div>
                  <button
                    className={styles.smallButton}
                    onClick={() => join(item)}
                    type="button"
                    aria-label={`Join ${item.name}`}
                  >
                    Join
                  </button>
                </li>
              ))}
          </ul>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.teamOptions}>
      <div>
        <p className={styles.flag}>{team.status}</p>
        <h3>{team.name}</h3>
        <ul className={styles.members}>
          {team.members.map((id) => (
            <li key={id}>
              {data.applications.find((item) => item.id === id)?.name ??
                "Teammate"}
            </li>
          ))}
        </ul>
        {team.status === "Draft" && (
          <button
            className={styles.smallButton}
            onClick={() => leave(team)}
            type="button"
          >
            Leave team
          </button>
        )}
      </div>
      {team.status === "Draft" ? (
        <form
          className={styles.form}
          key={team.id}
          onSubmit={(event) => saveIdea(event, team)}
        >
          <label>
            Track
            <select name="track" defaultValue={team.track}>
              {TRACKS.map((track, index) => (
                <option key={track.name} value={index}>
                  {track.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Idea title
            <input name="title" defaultValue={team.title} maxLength={64} />
          </label>
          <label>
            Pitch
            <textarea
              name="pitch"
              defaultValue={team.pitch}
              maxLength={480}
              rows={3}
              placeholder="What would you build, and for whom?"
            />
          </label>
          <div className={styles.ctas}>
            <button className={styles.smallButton} type="submit" value="draft">
              Save draft
            </button>
            <button className={styles.button} type="submit" value="submit">
              Submit idea <ArrowRight size={17} />
            </button>
          </div>
        </form>
      ) : (
        <div>
          <strong>{team.title}</strong>
          <p>{TRACKS[team.track]?.name}</p>
          <p>{team.pitch}</p>
        </div>
      )}
    </div>
  );
}

function Organizer({
  data,
  update,
  status,
}: {
  data: CircuitState;
  update: Update;
  status: (message: string) => void;
}) {
  const ideas = data.teams.filter((team) => team.status !== "Draft");
  const finalists = ideas.filter((team) => team.status === "Shortlisted");

  function review(application: Application, decision: Application["status"]) {
    if (
      decision !== "Approved" &&
      data.teams.some((team) => team.members.includes(application.id))
    ) {
      status("This participant already belongs to a team.");
      return;
    }
    update((state) => ({
      ...state,
      applications: state.applications.map((item) =>
        item.id === application.id ? { ...item, status: decision } : item,
      ),
    }));
    status(`${application.name} · ${decision}`);
  }

  function changeIdea(team: Team, nextStatus: Team["status"]) {
    update((state) => ({
      ...state,
      teams: state.teams.map((item) =>
        item.id === team.id ? { ...item, status: nextStatus } : item,
      ),
      winners: [0, 1, 2].map((index) =>
        state.winners[index] === team.id && nextStatus !== "Shortlisted"
          ? ""
          : state.winners[index],
      ) as CircuitState["winners"],
    }));
    status(
      `${team.title} · ${nextStatus === "Draft" ? "Returned to team" : nextStatus}`,
    );
  }

  function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const winners: CircuitState["winners"] = [
      readField(form, "award-0"),
      readField(form, "award-1"),
      readField(form, "award-2"),
    ];
    if (winners.some((id) => !finalists.some((team) => team.id === id))) {
      status("Choose a shortlisted team for every award.");
      return;
    }
    if (new Set(winners).size !== winners.length) {
      status("Choose a different team for each award.");
      return;
    }
    update((state) => ({ ...state, winners, published: true }));
    status("Results published on the event page.");
  }

  return (
    <div className={styles.organizer}>
      <div>
        <h3>Application review</h3>
        <ul className={styles.records}>
          {data.applications.map((item) => (
            <li key={item.id}>
              <div>
                <strong>{item.name}</strong>
                <small>
                  {item.role} · {item.status}
                </small>
              </div>
              <div className={styles.recordActions}>
                {item.status !== "Approved" && (
                  <button
                    className={styles.smallButton}
                    onClick={() => review(item, "Approved")}
                    type="button"
                    aria-label={`Approve ${item.name}`}
                  >
                    Approve
                  </button>
                )}
                {item.status === "Pending" && (
                  <button
                    className={styles.smallButton}
                    onClick={() => review(item, "Declined")}
                    type="button"
                    aria-label={`Decline ${item.name}`}
                  >
                    Decline
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h3>Idea review</h3>
        {ideas.length === 0 && <p>No ideas submitted.</p>}
        <ul className={styles.records}>
          {ideas.map((team) => (
            <li key={team.id}>
              <div>
                <strong>{team.title}</strong>
                <small>
                  {team.name} · {team.status}
                </small>
                <p>{team.pitch}</p>
              </div>
              {!data.published && (
                <div className={styles.recordActions}>
                  <button
                    className={styles.smallButton}
                    onClick={() =>
                      changeIdea(
                        team,
                        team.status === "Submitted"
                          ? "Shortlisted"
                          : "Submitted",
                      )
                    }
                    type="button"
                    aria-label={
                      team.status === "Submitted"
                        ? `Shortlist ${team.title}`
                        : `Unshortlist ${team.title}`
                    }
                  >
                    {team.status === "Submitted" ? "Shortlist" : "Unshortlist"}
                  </button>
                  <button
                    className={styles.smallButton}
                    onClick={() => changeIdea(team, "Draft")}
                    type="button"
                    aria-label={`Return ${team.title} to team`}
                  >
                    Return
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h3>Prize declaration</h3>
        <form
          className={styles.form}
          onSubmit={publish}
          key={String(data.published)}
        >
          {PRIZES.map((prize, index) => (
            <label key={prize.title}>
              {prize.title}
              <select
                name={`award-${index}`}
                defaultValue={data.winners[index]}
                required
              >
                <option value="">Choose a finalist</option>
                {finalists.map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <button className={styles.button} type="submit">
            {data.published ? "Update published results" : "Publish winners"}
          </button>
        </form>
      </div>
      <div>
        <h3>Wall moderation</h3>
        <ul className={styles.records}>
          {data.posts.map((post) => (
            <li key={post.id}>
              <div>
                <strong>@{post.name}</strong>
                <p>{post.message}</p>
              </div>
              <button
                className={styles.smallButton}
                onClick={() => {
                  update((state) => ({
                    ...state,
                    posts: state.posts.map((item) =>
                      item.id === post.id
                        ? { ...item, hidden: !item.hidden }
                        : item,
                    ),
                  }));
                  status(
                    post.hidden ? "Wall post restored." : "Wall post hidden.",
                  );
                }}
                type="button"
                aria-label={`${post.hidden ? "Restore" : "Hide"} post by ${post.name}`}
              >
                {post.hidden ? "Restore" : "Hide"}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function HackathonPortal() {
  const { data, setData, ready, stored } = useCircuit();
  const [panel, setPanel] = useState<Panel>("Application");
  const [message, setMessage] = useState("");
  const [wallMessage, setWallMessage] = useState("");
  const workspaceHeading = useRef<HTMLHeadingElement>(null);

  function switchPanel(next: Panel) {
    setPanel(next);
    setMessage("");
  }

  function openWorkspace(next: Panel) {
    switchPanel(next);
    workspaceHeading.current?.focus();
    workspaceHeading.current?.scrollIntoView({ block: "start" });
  }

  function postUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = readField(form, "handle").replace(/^@/, "");
    const text = readField(form, "update");
    if (!/^[\w.]{2,24}$/.test(name) || !text) {
      setWallMessage(
        "Enter a handle with 2–24 letters, numbers, underscores, or dots and an update.",
      );
      return;
    }
    const id = crypto.randomUUID();
    setData((state) => ({
      ...state,
      posts: [{ id, name, message: text, hidden: false }, ...state.posts],
    }));
    event.currentTarget.reset();
    setWallMessage("Update posted to the wall.");
  }

  return (
    <div className={styles.site}>
      <header className={styles.header}>
        <Link href="/projects" className={styles.back} target="_top">
          <ArrowLeft size={16} /> Work
        </Link>
        <a className={styles.wordmark} href="#circuit">
          <Zap fill="currentColor" size={19} /> OPEN CIRCUIT
        </a>
        <nav aria-label="Event navigation">
          <a href="#schedule">Schedule</a>
          <a href="#prizes">Prizes</a>
          <a href="#wall">Wall</a>
        </nav>
        <button
          onClick={() => openWorkspace("Organizer")}
          className={styles.organizerLink}
          type="button"
        >
          Organizer <ArrowUpRight size={15} />
        </button>
      </header>
      <main id="circuit">
        <section className={styles.hero} aria-labelledby="event-title">
          <div className={styles.heroCopy}>
            <p className={styles.kicker}>SAMPLE EVENT / WINTER 2027</p>
            <h1 id="event-title">
              A weekend
              <br />
              to build <em>it.</em>
            </h1>
            <p className={styles.heroDescription}>
              Bring one problem worth solving. Build a working prototype with a
              small team and put it in front of people by Sunday.
            </p>
            <div className={styles.eventMeta}>
              <span>
                <CalendarDays size={17} aria-hidden="true" /> 15–17 Jan 2027
              </span>
              <span>
                <MapPin size={17} aria-hidden="true" /> New Delhi · In person
              </span>
            </div>
            <div className={styles.ctas}>
              <button
                className={styles.button}
                onClick={() => openWorkspace("Application")}
                type="button"
              >
                Start an application <ArrowRight size={18} />
              </button>
              <a href="#tracks" className={styles.textLink}>
                Explore the tracks <ArrowDown size={16} />
              </a>
            </div>
          </div>
          <div className={styles.heroSide}>
            <div className={styles.poster} aria-hidden="true">
              <span className={styles.posterTop}>NEW DELHI / JAN. 2027</span>
              <div className={styles.posterMesh} />
              <div className={styles.posterOrbit} />
              <div className={styles.posterOrbitInner} />
              <div className={styles.posterTrace} />
              <div className={styles.posterPins} />
              <span className={styles.nodeNorth} />
              <span className={styles.nodeEast} />
              <span className={styles.nodeSouth} />
              <div className={styles.posterChip}>
                <Zap strokeWidth={1.2} fill="currentColor" />
              </div>
              <span className={styles.posterBottom}>OPEN CIRCUIT</span>
            </div>
            <Clock />
          </div>
        </section>
        <div className={styles.factStrip}>
          <span>
            <strong>48</strong> hours to build
          </span>
          <span>
            <strong>1–4</strong> people per team
          </span>
          <span>
            <strong>₹1L</strong> in prizes
          </span>
          <span>
            <strong>Free</strong> to apply
          </span>
        </div>
        <section className={styles.section} id="tracks">
          <h2>Pick a track.</h2>
          <div className={styles.tracks}>
            {TRACKS.map((track) => (
              <article key={track.name}>
                <h3>{track.name}</h3>
                <p>{track.prompt}</p>
                <p>{track.example}</p>
              </article>
            ))}
          </div>
        </section>
        <section className={styles.section} id="schedule">
          <h2>The weekend</h2>
          <p>All times in IST.</p>
          <ol className={styles.schedule}>
            {AGENDA.map((item) => (
              <li key={item.date}>
                <time dateTime={item.date}>
                  {item.day}
                  <strong>{item.time}</strong>
                </time>
                <div>
                  <h3>{item.label}</h3>
                  <p>{item.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
        <section className={styles.section} id="workspace">
          <h2 ref={workspaceHeading} tabIndex={-1}>
            Event workspace
          </h2>
          <p>Sample event. Entries and updates stay in this browser.</p>
          <fieldset className={styles.panelNav}>
            <legend className="sr-only">Workspace view</legend>
            {PANELS.map((item) => (
              <button
                key={item}
                aria-pressed={panel === item}
                onClick={() => switchPanel(item)}
                type="button"
              >
                {item}
              </button>
            ))}
          </fieldset>
          <div className={styles.workspace}>
            {!ready ? (
              <p>Loading sample workspace…</p>
            ) : panel === "Application" ? (
              <ApplicationForm
                data={data}
                update={setData}
                status={setMessage}
                openTeam={() => switchPanel("Team & idea")}
              />
            ) : panel === "Team & idea" ? (
              <TeamWorkspace data={data} update={setData} status={setMessage} />
            ) : (
              <Organizer data={data} update={setData} status={setMessage} />
            )}
          </div>
          <output className={styles.feedback}>{message}</output>
          {!stored && (
            <p>
              Browser storage is unavailable. This session can still be used.
            </p>
          )}
        </section>
        <section className={styles.section} id="prizes">
          <h2>Prizes & results</h2>
          <p>
            {data.published
              ? "The judges have published the results."
              : "Judges publish results after demo day."}
          </p>
          <div className={styles.prizes}>
            {PRIZES.map((prize, index) => (
              <article key={prize.title}>
                <h3>{prize.title}</h3>
                <strong>{prize.amount}</strong>
                {data.published && (
                  <p>
                    {
                      data.teams.find((item) => item.id === data.winners[index])
                        ?.name
                    }
                  </p>
                )}
              </article>
            ))}
          </div>
          <p>
            Judges look for a useful idea, a working prototype, and a clear
            demonstration.
          </p>
        </section>
        <section className={styles.section} id="wall">
          <h2>Tweet wall</h2>
          <p>#OpenCircuit · Sample posts from the event floor.</p>
          <div className={styles.wall}>
            {data.posts
              .filter((post) => !post.hidden)
              .map((post) => (
                <article key={post.id}>
                  <strong>@{post.name}</strong>
                  <p>{post.message}</p>
                </article>
              ))}
            <form className={styles.form} onSubmit={postUpdate}>
              <label>
                Display handle
                <input
                  name="handle"
                  maxLength={25}
                  required
                  placeholder="@alex"
                />
              </label>
              <label>
                Update
                <textarea name="update" rows={2} maxLength={240} required />
              </label>
              <button
                className={styles.smallButton}
                disabled={!ready}
                type="submit"
              >
                Post to wall <ArrowRight size={15} />
              </button>
            </form>
          </div>
          <output className={styles.feedback}>{wallMessage}</output>
        </section>
        <section className={styles.section} aria-labelledby="faq">
          <h2 id="faq">Before you apply</h2>
          <div className={styles.faq}>
            <details>
              <summary>Can I apply on my own?</summary>
              <p>
                Yes. Apply as an individual and find teammates during the
                opening session.
              </p>
            </details>
            <details>
              <summary>Do I need to know how to code?</summary>
              <p>
                No. A team can use design, research, writing, testing, and
                development. Beginners are welcome.
              </p>
            </details>
            <details>
              <summary>What should we submit?</summary>
              <p>
                A short pitch, the track you entered, and a working prototype to
                show the judges on Sunday.
              </p>
            </details>
          </div>
        </section>
      </main>
      <footer className={styles.footer}>
        <span>
          <Zap size={16} fill="currentColor" /> Open Circuit
        </span>
        <Link href="/projects" target="_top">
          Back to AKXOST Work <ArrowUpRight size={16} />
        </Link>
      </footer>
    </div>
  );
}
