"use client";

import { useState } from "react";
import { Meter, Options, Sample } from "./sample";
import s from "./sample.module.css";

const enquiries = [
  {
    topic: "Correct a name",
    question: "How do I ask for a spelling correction?",
    steps: [
      "Identify the office that issued the record",
      "Describe the spelling difference without including personal details",
      "Check the issuing office’s current correction instructions",
    ],
  },
  {
    topic: "Check a request",
    question: "Where can I check the status of a request?",
    steps: [
      "Identify the service that received the request",
      "Locate the original acknowledgement",
      "Confirm the service’s official status channel",
    ],
  },
  {
    topic: "Replace a record",
    question: "Who can explain the replacement process?",
    steps: [
      "Identify which type of record was lost",
      "Find its issuing department",
      "Check the department’s current replacement instructions",
    ],
  },
];
export function GuidedEnquiry() {
  const [topic, setTopic] = useState(enquiries[0].topic);
  const [done, setDone] = useState<string[]>([]);
  const current =
    enquiries.find((item) => item.topic === topic) ?? enquiries[0];
  return (
    <Sample title="Prepare an enquiry" hue={245}>
      <Options
        label="Example question"
        value={topic}
        options={enquiries.map((item) => item.topic)}
        onChange={(v) => {
          setDone([]);
          setTopic(v);
        }}
      />
      <h3>{current.question}</h3>
      <div>
        {current.steps.map((step) => (
          <label key={step}>
            <input
              type="checkbox"
              checked={done.includes(step)}
              onChange={() =>
                setDone(
                  done.includes(step)
                    ? done.filter((s) => s !== step)
                    : [...done, step],
                )
              }
            />
            {step}
          </label>
        ))}
      </div>
      <Meter
        label={`${done.length} of 3 preparation steps complete`}
        amount={done.length}
        total={3}
      />
      <output>
        {done.length === 3
          ? "Ready to ask the issuing office. No request was submitted."
          : `Next step · ${current.steps.find((step) => !done.includes(step))}`}
      </output>
      <small>
        Fictional examples with a fixed checklist. No document upload, ID number
        or sign-in needed.
      </small>
    </Sample>
  );
}

const questions = [
  {
    question:
      "Two workers both read 8, then each writes back 9. What happened?",
    answers: [
      "The second write lost an increment",
      "Both increments were recorded",
      "The counter is too small",
    ],
    correct: 0,
    reason:
      "Both workers computed the next value from the same starting point. The expected result was 10.",
  },
  {
    question: "How would you prevent that race in one SQL statement?",
    answers: [
      "Delay one worker",
      "Read and then replace the value in two calls",
      "Increment the column atomically",
    ],
    correct: 2,
    reason:
      "An operation such as SET count = count + 1 applies the update against the current row value.",
  },
  {
    question: "Which test checks for lost updates?",
    answers: [
      "Read an idle counter twice",
      "Run 100 concurrent increments from zero and expect 100",
      "Run one increment and check for a positive result",
    ],
    correct: 1,
    reason:
      "Overlapping updates exercise the race. Compare the final count with the number of completed operations.",
  },
];
export function PracticeRound() {
  const [answers, submit] = useState<number[]>([]);
  const [index, next] = useState(0);
  const task = questions[index];
  const chosen = answers[index];
  const score = answers.filter(
    (value, i) => value === questions[i].correct,
  ).length;
  return (
    <Sample title="Concurrency drill" hue={213}>
      <Meter
        label={`Answered ${answers.length} of ${questions.length} · Score ${score}`}
        amount={answers.length}
        total={questions.length}
      />
      {task ? (
        <>
          <h3>{task.question}</h3>
          <div className={s.stack}>
            {task.answers.map((item, i) => (
              <button
                key={item}
                type="button"
                className={s.wide}
                disabled={chosen !== undefined}
                aria-pressed={chosen === i}
                onClick={() => submit([...answers, i])}
              >
                {item}
              </button>
            ))}
          </div>
          {chosen !== undefined && (
            <>
              <output>
                <strong>
                  {chosen === task.correct
                    ? "Correct"
                    : `Best answer · ${task.answers[task.correct]}`}
                </strong>
                {task.reason}
              </output>
              <button
                type="button"
                className={s.primary}
                onClick={() => next(index + 1)}
              >
                {index === questions.length - 1
                  ? "Review round"
                  : "Next question"}
              </button>
            </>
          )}
        </>
      ) : (
        <>
          <h3>
            Round complete · {score} of {questions.length} correct
          </h3>
          <ol>
            {questions.map((item, i) => (
              <li key={item.question}>
                <div>
                  <small>
                    {answers[i] === item.correct ? "Correct" : "Review"}
                  </small>
                  {item.answers[item.correct]}
                </div>
              </li>
            ))}
          </ol>
          <button
            type="button"
            onClick={() => {
              next(0);
              submit([]);
            }}
          >
            Try again
          </button>
        </>
      )}
    </Sample>
  );
}

const topics = ["Arrays", "Trees", "Graphs"];
const exercises = [
  ["Find a pair with a target sum", "Merge two sorted arrays"],
  ["Walk a tree by level", "Measure its maximum depth"],
  ["Search for a route", "Flag a cycle"],
];
export function PracticePlan() {
  const [minutes, setMinutes] = useState(25);
  const [topic, setTopic] = useState(topics[0]);
  const [completed, mark] = useState<string[]>([]);
  const pair = exercises[topics.indexOf(topic)];
  const plan: [string, number][] =
    minutes >= 45
      ? [
          [pair[0], 20],
          [pair[1], minutes - 30],
          ["Review the trade-offs", 5],
          ["Write notes", 5],
        ]
      : [
          [pair[0], minutes - 5],
          ["Write notes", 5],
        ];
  const elapsed = plan.reduce(
    (sum, [name, length]) => sum + (completed.includes(name) ? length : 0),
    0,
  );
  return (
    <Sample title="Today’s coding practice" hue={161}>
      <div className={s.columns}>
        <Options
          label="Practice topic"
          options={topics}
          value={topic}
          onChange={(v) => {
            setTopic(v);
            mark([]);
          }}
        />
        <label>
          Time available · {minutes} minutes
          <input
            type="range"
            min={15}
            max={90}
            step={5}
            value={minutes}
            onChange={(e) => {
              setMinutes(Number(e.target.value));
              mark([]);
            }}
          />
        </label>
      </div>
      <ul>
        {plan.map(([task, duration]) => (
          <li key={task}>
            <label>
              <input
                type="checkbox"
                checked={completed.includes(task)}
                onChange={() =>
                  mark(
                    completed.includes(task)
                      ? completed.filter((name) => name !== task)
                      : [...completed, task],
                  )
                }
              />
              {task}
            </label>
            <strong>{duration} min</strong>
          </li>
        ))}
      </ul>
      <Meter
        label={
          elapsed === minutes
            ? "Practice complete"
            : `${minutes - elapsed} minutes left`
        }
        amount={elapsed}
        total={minutes}
      />
    </Sample>
  );
}
