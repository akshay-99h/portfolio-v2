import type { Ref } from "react";
import { BUBBLE, PHONE, RECEIPT, STARS } from "./line-shapes";
import styles from "./story.module.css";

const MEALS = ["Rajma and rice", "Lemon chicken", "Paneer wraps"] as const;

const ORDERS = [
  ["Studio North", "24"],
  ["Harbour Legal", "18"],
  ["Fieldwork", "31"],
] as const;

/** Heights match the rising line drawn over them. */
const WEEKS = [6, 8, 7.5, 12, 14, 19, 26] as const;

const SOURCES = [
  ["Launch site", 46],
  ["Outreach", 31],
  ["App stores", 23],
] as const;

/** A made-up product. The line in front of it draws the outlines. */
export function StoryBoard({ ref }: { ref: Ref<HTMLDivElement> }) {
  return (
    <div
      className={styles.scene}
      role="img"
      aria-label="An example lunch-ordering product. One line draws an idea, breaks apart and rejoins as a product, its screens, a paid order, a sales dashboard and a customer's review."
    >
      <div className={styles.board} ref={ref}>
        <div className={styles.chapter} data-chapter="Idea">
          <p className={styles.caption} data-item>
            “Home-cooked lunches for office teams”
          </p>
        </div>

        <div className={styles.chapter} data-chapter="Product">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <path d="M50 8L78 24L50 40L22 24Z" fill="#ff8757" />
            <path d="M22 24L50 40V72L22 56Z" fill="#c45f3b" />
            <path d="M78 24L50 40V72L78 56Z" fill="#7d3a2a" />
          </svg>
          <p className={styles.caption} data-item>
            Order a week of lunches in one go
          </p>
        </div>

        <div className={styles.chapter} data-chapter="Screens">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <rect x="6" y="14" width="88" height="58" rx="3" fill="#fff" />
            <path d={PHONE} fill="#fffaf5" />
          </svg>
          <div className={styles.kitchen}>
            <b data-item>Kitchen, Monday</b>
            {ORDERS.map(([office, count]) => (
              <span key={office} data-item>
                {office}
                <b>{count}</b>
              </span>
            ))}
          </div>
          <div className={styles.phone}>
            <b data-item>Tiffin</b>
            {MEALS.map((meal) => (
              <span key={meal} data-item>
                <i data-meal={meal} />
                {meal}
              </span>
            ))}
            <em data-item>Order</em>
          </div>
        </div>

        <div className={styles.chapter} data-chapter="Purchase">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <path d={RECEIPT} fill="#fff" />
          </svg>
          <div className={styles.receipt}>
            <b data-item>Order paid</b>
            <span data-item>
              24 lunches <span>₹3,600</span>
            </span>
            <span data-item>
              Delivery <span>Free</span>
            </span>
            <strong data-item>
              Total <span>₹3,600</span>
            </strong>
          </div>
        </div>

        <div className={styles.chapter} data-chapter="Growth">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <rect x="6" y="10" width="88" height="74" rx="3" fill="#fff" />
            {WEEKS.map((height, index) => (
              <rect
                key={height}
                data-week
                x={12 + index * 7}
                y={79 - height}
                width="5"
                height={height}
                rx="1"
                fill={index === WEEKS.length - 1 ? "#ff8757" : "#2f45e0"}
              />
            ))}
          </svg>
          <div className={styles.stats}>
            <span data-item>
              Lunches this week
              <b data-count>942</b>
            </span>
            <span data-item>
              Offices
              <b data-count>53</b>
            </span>
            <span data-item>
              Order again
              <b>
                <span data-count>82</span>%
              </b>
            </span>
          </div>
          <p className={styles.chartName} data-item>
            New offices each week
          </p>
          <div className={styles.sources}>
            <p data-item>Found us through</p>
            {SOURCES.map(([name, share]) => (
              <span key={name} data-item>
                {name}
                <b>{share}%</b>
                <i style={{ width: `${share * 2}%` }} />
              </span>
            ))}
          </div>
        </div>

        <div className={styles.chapter} data-chapter="Feedback">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <path d={BUBBLE} fill="#fff" />
            {STARS.map((star) => (
              <path key={star} d={star} fill="#ff8757" />
            ))}
          </svg>
          <div className={styles.review}>
            <p data-item>Everyone ate. Nobody asked me to sort lunch again.</p>
            <span data-item>Office manager, 24 people</span>
          </div>
          <p className={styles.next} data-item>
            Next version: allergy notes
          </p>
        </div>
      </div>
      <p className={styles.note} data-note>
        Example product
      </p>
    </div>
  );
}
