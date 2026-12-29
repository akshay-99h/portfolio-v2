"use client";

import { useState } from "react";
import { Meter, rupees, Sample } from "./sample";
import s from "./sample.module.css";

// Door centre in the same 320-unit drawing as Vastutva's sample plan.
const entrance = (Math.atan2(128.5 - 160, 160 - 271) * 180) / Math.PI + 360;
const compass = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
export function FloorPlan() {
  const [north, setNorth] = useState(30);
  const [zones, setZones] = useState(16);
  const angle = (entrance - north + 360) % 360;
  const zoneSize = 360 / zones;
  const zone = Math.round(angle / zoneSize) % zones;
  const marks = Array.from(
    { length: zones },
    (_, i) => i * zoneSize - zoneSize / 2,
  );
  return (
    <Sample title="Compass overlay" hue={49}>
      <div className={s.columns}>
        <svg
          viewBox="-30 -30 380 380"
          className={s.graph}
          role="img"
          aria-label="Four rooms with an entrance marked on the bottom wall"
        >
          <title>Sample floor plan with adjustable north</title>
          <rect
            x="41"
            y="49"
            width="238"
            height="222"
            fill="#f9ecd8"
            stroke="#784d35"
            strokeWidth="5"
          />
          <path
            d="M41 148H158V49 M158 271V182H279 M158 182V148 M218 182V271"
            fill="none"
            stroke="#784d35"
            strokeWidth="4"
          />
          <rect
            x="56"
            y="64"
            width="56"
            height="31"
            rx="2"
            fill="#d6e2dc"
            stroke="#6b8477"
            strokeWidth="2"
          />
          <rect
            x="186"
            y="64"
            width="62"
            height="44"
            rx="3"
            fill="#e4c998"
            stroke="#9b7742"
            strokeWidth="2"
          />
          <rect
            x="55"
            y="190"
            width="54"
            height="52"
            rx="4"
            fill="#dbcfb9"
            stroke="#9d7d54"
            strokeWidth="2"
          />
          <rect
            x="228"
            y="201"
            width="38"
            height="22"
            rx="2"
            fill="#d6e2dc"
            stroke="#6b8477"
            strokeWidth="2"
          />
          <g transform={`rotate(${north} 160 160)`}>
            <circle
              cx="160"
              cy="160"
              r="150"
              fill="none"
              stroke="currentColor"
            />
            <path
              transform={`rotate(${zone * zoneSize} 160 160)`}
              d={`M160 160 L${160 - 150 * Math.sin(Math.PI / zones)} ${160 - 150 * Math.cos(Math.PI / zones)} A150 150 0 0 1 ${160 + 150 * Math.sin(Math.PI / zones)} ${160 - 150 * Math.cos(Math.PI / zones)} Z`}
              fill="#df7125"
              opacity=".5"
            />
            {marks.map((mark) => (
              <path
                key={mark}
                transform={`rotate(${mark} 160 160)`}
                d="M160 160V10"
                stroke="#b07f4b"
                opacity=".75"
                strokeDasharray="2 3"
              />
            ))}
            <path
              d="M160 160V14 M154 26L160 12L166 26"
              fill="none"
              stroke="#b22e26"
              strokeWidth="3"
            />
            {compass.map((label, i) => (
              <text
                key={label}
                fontSize="16"
                textAnchor="middle"
                fill="currentColor"
                fontWeight="bold"
                x="160"
                y="-6"
                transform={`rotate(${45 * i} 160 160) rotate(${-north - i * 45} 160 -10)`}
              >
                {label}
              </text>
            ))}
          </g>
          <path d="M115 270H142" stroke="#f9ecd8" strokeWidth="8" />
          <path
            d="M115 270V244 A26 26 0 0 1 141 270"
            stroke="#784d35"
            strokeWidth="2"
            fill="none"
          />
          <circle
            cx="128.5"
            cy="271"
            r="6"
            fill="#ba381e"
            stroke="white"
            strokeWidth="2"
          />
        </svg>
        <div className={s.stack}>
          <h3>Compass detail</h3>
          <div className={s.actions}>
            {[8, 16, 32].map((n) => (
              <button
                type="button"
                key={n}
                aria-pressed={n === zones}
                onClick={() => setZones(n)}
              >
                {n} zones
              </button>
            ))}
          </div>
          <label>
            North · {north}° clockwise
            <input
              type="range"
              min="0"
              max="359"
              value={north}
              onChange={(e) => setNorth(Number(e.target.value))}
            />
          </label>
          <output>
            <strong>
              Entrance · Zone {zone + 1} of {zones}
            </strong>
            {Math.round(angle) % 360}° from north ·{" "}
            {compass[Math.round(angle / 45) % 8]}
          </output>
          <small>
            The red dot marks the entrance. The shaded sector follows its
            bearing as you rotate north.
          </small>
        </div>
      </div>
    </Sample>
  );
}

const curve = [100, 96, 93, 97, 102, 99, 104];
const x = (i: number) => 20 + i * 50;
const y = (value: number) => 24 + (105 - value) * 7;
const points = (values: number[]) =>
  values.map((value, i) => `${x(i)},${y(value)}`).join(" ");
export function CostReport() {
  const [cost, setCost] = useState(0);
  const [step, setStep] = useState(curve.length - 1);
  const net = curve.map((value, i) => value - i * cost);
  const low = Math.min(...net);
  return (
    <Sample title="Simulated equity" hue={210}>
      <div className={s.columns}>
        <svg
          viewBox="0 0 340 176"
          className={s.graph}
          role="img"
          aria-label={`Session values after costs: ${net.map((n) => n.toFixed(2)).join(", ")}`}
        >
          <title>Gross and net equity by session</title>
          {[90, 95, 100, 105].map((n) => (
            <g key={n}>
              <line
                x1={20}
                x2={320}
                y1={y(n)}
                y2={y(n)}
                stroke="currentColor"
                opacity=".22"
              />
              <text x={20} y={y(n) - 5} fontSize={10} fill="currentColor">
                {n}
              </text>
            </g>
          ))}
          <polyline
            points={points(curve)}
            fill="none"
            stroke="currentColor"
            strokeDasharray="4 4"
            opacity=".55"
            strokeWidth="2"
          />
          <polyline
            points={points(net)}
            fill="none"
            stroke="currentColor"
            strokeWidth={3}
            strokeLinejoin="round"
          />
          {net.map((v, i) => (
            <g key={x(i)}>
              <circle
                cx={x(i)}
                cy={y(v)}
                r={i === step ? 5.5 : 3.2}
                fill="currentColor"
              />
              <text
                x={x(i)}
                y="163"
                textAnchor="middle"
                fontSize={12}
                fill="currentColor"
              >
                {i || "Start"}
              </text>
            </g>
          ))}
        </svg>
        <div className={s.stack}>
          <label>
            Cost per session · {cost.toFixed(2)} points
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={cost}
              onChange={(e) => setCost(Number(e.target.value))}
            />
          </label>
          <label>
            {step ? `Session ${step}` : "Opening value"}
            <input
              type="range"
              min="0"
              max={net.length - 1}
              value={step}
              onChange={(e) => setStep(Number(e.target.value))}
            />
          </label>
          <output>
            <strong>
              Net {net[step].toFixed(2)} · Gross {curve[step].toFixed(2)}
            </strong>
            Costs so far · {(step * cost).toFixed(2)}
          </output>
        </div>
      </div>
      <div className={s.row}>
        <span>
          Lowest net value <strong>{low.toFixed(2)}</strong>
        </span>
        <span>
          Closing net value <strong>{net[net.length - 1].toFixed(2)}</strong>
        </span>
      </div>
      <small>
        Fixed sample series. Each session deducts the same cost. The dashed line
        shows the original series.
      </small>
    </Sample>
  );
}

export function AprilBudget() {
  const [amount, setAmount] = useState("850");
  const [expenses, setExpenses] = useState<number[]>([]);
  const [paid, setPaid] = useState(false);
  const spent = expenses.reduce((sum, n) => sum + n, 3600);
  const remaining = 5000 - spent;
  const valid = /^[1-9]\d{0,5}$/.test(amount);
  return (
    <Sample title="April · Groceries" hue={174}>
      <div className={s.columns}>
        <div className={s.stack}>
          <Meter
            label={`${rupees(spent)} spent of ₹5,000`}
            amount={spent}
            total={5000}
          />
          <output>
            <strong className={s.amount}>
              {rupees(Math.abs(remaining))}{" "}
              {remaining >= 0 ? "left" : "over budget"}
            </strong>
            {expenses.length} new entries
          </output>
          <label>
            Expense (₹)
            <input
              inputMode="numeric"
              maxLength={6}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </label>
          {!valid && <small>Enter a positive whole number.</small>}
          <div className={s.actions}>
            <button
              type="button"
              className={s.primary}
              disabled={!valid}
              onClick={() => setExpenses([...expenses, Number(amount)])}
            >
              Add expense
            </button>
            <button
              type="button"
              disabled={!expenses.length}
              onClick={() => setExpenses(expenses.slice(0, -1))}
            >
              Undo last
            </button>
          </div>
        </div>
        <div className={s.stack}>
          <h3>Loan schedule</h3>
          <div className={s.row}>
            12 April · ₹2,000 <strong>{paid ? "Paid" : "Due"}</strong>
          </div>
          <button type="button" onClick={() => setPaid(!paid)}>
            {paid ? "Undo payment" : "Record payment"}
          </button>
          <small>Loan payments stay separate from the grocery limit.</small>
        </div>
      </div>
    </Sample>
  );
}
