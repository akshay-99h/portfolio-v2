import { Check } from "lucide-react";
import styles from "./example.module.css";

const ANSWERS = [
  ["Who is it for?", "Office managers feeding a team"],
  ["What comes first?", "Ordering a week of lunches"],
  ["What can wait?", "Ratings, rewards, a second city"],
] as const;

const DAYS = [
  ["Mon", "Rajma and rice"],
  ["Tue", "Lemon chicken"],
  ["Wed", "Paneer wraps"],
  ["Thu", "Dal and roti"],
] as const;

const ORDERS = [
  ["Studio North", "24 lunches"],
  ["Harbour Legal", "18 lunches"],
  ["Fieldwork", "31 lunches"],
] as const;

const CHECKS = [
  "Payments tested",
  "Offices only see their own orders",
  "Backup restored",
] as const;

const GROWTH = [22, 30, 28, 44, 52, 70, 96] as const;

/** A made-up product. The launch timeline moves the parts marked data-part. */
export function ExampleProduct() {
  return (
    <div
      className={styles.scene}
      role="img"
      aria-label="An example lunch-ordering product, going from a written idea to a design, a working app and a launch"
    >
      <div className={styles.brief} data-part="brief">
        <p className={styles.idea}>Home-cooked lunches for office teams</p>
        <ul>
          {ANSWERS.map(([question, answer]) => (
            <li key={question} data-part="answer">
              <span>{question}</span>
              {answer}
            </li>
          ))}
        </ul>
      </div>

      <div className={styles.phone} data-part="phone">
        <div className={styles.wire}>
          <i data-part="wire" style={{ width: "42%", height: 14 }} />
          <i data-part="wire" style={{ width: "88%", height: 26 }} />
          <i data-part="wire" style={{ height: 46 }} />
          <i data-part="wire" style={{ height: 46 }} />
          <i data-part="wire" style={{ height: 46 }} />
          <i data-part="wire" style={{ height: 40, marginTop: "auto" }} />
        </div>
        <div className={styles.screen} data-part="screen">
          <p className={styles.app}>Tiffin</p>
          <p className={styles.appTitle}>Next week’s lunches</p>
          <ul>
            {DAYS.map(([day, meal]) => (
              <li key={day}>
                <span className={styles.dish} data-day={day} />
                <span>
                  <small>{day}</small>
                  {meal}
                </span>
              </li>
            ))}
          </ul>
          <span className={styles.order}>Order for 24 people</span>
        </div>
      </div>

      <div className={styles.kitchen} data-part="kitchen">
        <p>Kitchen, Monday</p>
        <ul>
          {ORDERS.map(([office, count]) => (
            <li key={office} data-part="order">
              <b>{office}</b>
              {count}
            </li>
          ))}
        </ul>
        <ul className={styles.checks}>
          {CHECKS.map((check) => (
            <li key={check}>
              <span data-part="check">
                <Check size={12} strokeWidth={3} />
              </span>
              {check}
            </li>
          ))}
        </ul>
      </div>

      <div className={styles.left}>
        <div className={styles.page} data-part="channel-left">
          <small>Launch site</small>
          <b>Lunch, sorted for the whole office</b>
          <span>See this week’s menu</span>
        </div>
        <div className={styles.message} data-part="channel-left">
          <small>Outreach</small>
          Hi Meera, who sorts lunch for your team on Mondays?
        </div>
      </div>
      <div className={styles.right}>
        <div className={styles.store} data-part="channel-right">
          <span className={styles.icon} />
          <span>
            <b>Tiffin</b>
            Lunches
          </span>
          <span className={styles.get}>Get</span>
        </div>
        <div className={styles.growth} data-part="channel-right">
          <small>New offices each week</small>
          <div>
            {GROWTH.map((height) => (
              <i
                key={height}
                data-part="growth"
                style={{ height: `${height}%` }}
              />
            ))}
          </div>
        </div>
      </div>
      <p className={styles.note} data-part="note">
        Example product
      </p>
    </div>
  );
}
