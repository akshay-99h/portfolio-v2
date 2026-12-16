"use client";

import {
  ArrowDown,
  ArrowUp,
  Coins,
  RefreshCw,
  Snowflake,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  type AnalyticsSummary,
  getLocalSummary,
  sendSingleEvent,
} from "../local-events";

const GAME_ID = "blizzard-market";

const COMMODITIES = [
  {
    id: "ice_core",
    label: "Ice Core",
    short: "ICR",
    base: 48,
    sensitivity: 1.12,
    color: "#818cf8",
  },
  {
    id: "fuel_cell",
    label: "Fuel Cell",
    short: "FCL",
    base: 62,
    sensitivity: 1.04,
    color: "#2dd4bf",
  },
  {
    id: "storm_salt",
    label: "Storm Salt",
    short: "SSL",
    base: 34,
    sensitivity: 1.26,
    color: "#fcd34d",
  },
  {
    id: "rift_alloy",
    label: "Rift Alloy",
    short: "RAL",
    base: 79,
    sensitivity: 0.92,
    color: "#f472b6",
  },
] as const;

type CommodityId = (typeof COMMODITIES)[number]["id"];
type TradeSide = "buy" | "sell";
type Prediction = "up" | "down" | null;
type CommodityMap = Record<CommodityId, number>;
type PriceHistoryPoint = { tick: number } & CommodityMap;

type MarketQuest = {
  title: string;
  targetNetWorth: number;
  reward: number;
};

function createRunId() {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return `run-${crypto.randomUUID()}`;
  }

  return `run-${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`;
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function createCommodityMap(
  initializer: (item: (typeof COMMODITIES)[number]) => number,
): CommodityMap {
  return COMMODITIES.reduce((acc, item) => {
    acc[item.id] = initializer(item);
    return acc;
  }, {} as CommodityMap);
}

function createHistoryPoint(
  tick: number,
  prices: CommodityMap,
): PriceHistoryPoint {
  return {
    tick,
    ice_core: prices.ice_core,
    fuel_cell: prices.fuel_cell,
    storm_salt: prices.storm_salt,
    rift_alloy: prices.rift_alloy,
  };
}

function floorClamp(price: number) {
  return Math.max(6, price);
}

function createQuest(): MarketQuest {
  const target = randomInt(1550, 2350);
  const reward = randomInt(120, 220);

  return {
    title: "Close above target net worth",
    targetNetWorth: target,
    reward,
  };
}

function getRank(score: number): { label: string; color: string } {
  if (score >= 1400) {
    return { label: "Legend Trader", color: "#f59e0b" };
  }
  if (score >= 900) {
    return { label: "Floor Captain", color: "#2dd4bf" };
  }
  if (score >= 450) {
    return { label: "Pro Speculator", color: "#818cf8" };
  }
  if (score >= 180) {
    return { label: "Junior Broker", color: "#f472b6" };
  }
  return { label: "Rookie", color: "#94a3b8" };
}

function PriceHistory({
  history,
  selected,
}: {
  history: PriceHistoryPoint[];
  selected: CommodityId;
}) {
  const width = 400;
  const height = 240;
  const padding = 20;
  const observed = history.flatMap((point) =>
    COMMODITIES.map(({ id }) => point[id]),
  );
  const low = Math.min(0, ...observed);
  const span = Math.max(1, ...observed) - low;
  const last = history.length - 1;

  return (
    <>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full"
        role="img"
        aria-label="Market price history"
      >
        <title>Market price history</title>
        {[0, 1, 2, 3, 4].map((band) => (
          <line
            key={band}
            x1={padding}
            x2={width - padding}
            y1={padding + ((height - 2 * padding) * band) / 4}
            y2={padding + ((height - 2 * padding) * band) / 4}
            stroke="var(--border)"
            strokeDasharray="3 4"
          />
        ))}
        {COMMODITIES.map(({ id, color }) => {
          const points = history.map((point, index) => {
            const x =
              padding + (index / Math.max(1, last)) * (width - 2 * padding);
            const y =
              height -
              padding -
              ((point[id] - low) / span) * (height - 2 * padding);
            return `${x},${y}`;
          });
          return last > 0 ? (
            <polyline
              key={id}
              fill="none"
              stroke={color}
              strokeWidth={id === selected ? 4 : 2}
              points={points.join(" ")}
            />
          ) : (
            <circle
              key={id}
              cx={padding}
              cy={
                height -
                padding -
                (((history[0]?.[id] ?? 0) - low) / span) *
                  (height - 2 * padding)
              }
              r="4"
              fill={color}
            />
          );
        })}
      </svg>
      <ul className="flex flex-wrap justify-center gap-3 pb-2 text-xs">
        {COMMODITIES.map(({ id, short, color }) => (
          <li key={id} style={{ color }}>
            {short}
          </li>
        ))}
      </ul>
    </>
  );
}

export default function Page() {
  const [runId, setRunId] = useState(() => createRunId());
  const [turn, setTurn] = useState(0);
  const [prices, setPrices] = useState<CommodityMap>(() =>
    createCommodityMap((item) => item.base),
  );
  const [priceChanges, setPriceChanges] = useState<CommodityMap>(() =>
    createCommodityMap(() => 0),
  );
  const [inventory, setInventory] = useState<CommodityMap>(() =>
    createCommodityMap(() => 0),
  );
  const [cash, setCash] = useState(1200);
  const [volatility, setVolatility] = useState(1);
  const [selectedCommodity, setSelectedCommodity] =
    useState<CommodityId>("ice_core");
  const [lastEvent, setLastEvent] = useState(
    "Market open. Press Tick Market to randomize all prices.",
  );
  const [rapidFlipCount, setRapidFlipCount] = useState(0);
  const [lastTradeSide, setLastTradeSide] = useState<TradeSide | "none">(
    "none",
  );
  const [prediction, setPrediction] = useState<Prediction>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [quest, setQuest] = useState<MarketQuest>(() => createQuest());
  const [questClaimed, setQuestClaimed] = useState(false);
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [tickerFeed, setTickerFeed] = useState<string[]>([
    "Opening bell: cold demand stable, spreads are tight.",
  ]);
  const [priceHistory, setPriceHistory] = useState<PriceHistoryPoint[]>(() => {
    const initialPrices = createCommodityMap((item) => item.base);
    return [createHistoryPoint(0, initialPrices)];
  });

  const netWorth = useMemo(
    () =>
      cash +
      COMMODITIES.reduce(
        (acc, item) => acc + inventory[item.id] * prices[item.id],
        0,
      ),
    [cash, inventory, prices],
  );

  const selectedPrice = prices[selectedCommodity];
  const selectedInventory = inventory[selectedCommodity];
  const rank = useMemo(() => getRank(score), [score]);
  const questReached = netWorth >= quest.targetNetWorth;

  const refreshSummary = useCallback(() => {
    setSummary(getLocalSummary(GAME_ID));
  }, []);

  useEffect(() => {
    void sendSingleEvent({
      gameId: GAME_ID,
      eventType: "session_start",
      runId,
      metadata: {
        mode: "market_open",
      },
    });
    void refreshSummary();
  }, [refreshSummary, runId]);

  const addTicker = (line: string) => {
    setTickerFeed((current) => [line, ...current].slice(0, 6));
  };

  const tickMarket = () => {
    const macroRoll = randomInt(-5, 5);
    const volatilityKick = Math.max(
      1,
      Math.min(4, volatility + randomInt(-1, 1)),
    );

    const nextPrices = { ...prices };
    const nextChanges = createCommodityMap(() => 0);

    for (const commodity of COMMODITIES) {
      const weatherNoise = randomInt(-4, 4);
      const delta = Math.round(
        (macroRoll * commodity.sensitivity + weatherNoise) *
          (0.28 + volatilityKick * 0.24),
      );
      nextPrices[commodity.id] = floorClamp(prices[commodity.id] + delta);
      nextChanges[commodity.id] = delta;
    }

    const selectedDelta = nextChanges[selectedCommodity];
    const selectedLabel =
      COMMODITIES.find((item) => item.id === selectedCommodity)?.label ??
      "Asset";
    const direction = selectedDelta >= 0 ? "spike" : "drop";
    const macroLabel =
      macroRoll > 0
        ? "demand pulse"
        : macroRoll < 0
          ? "supply pressure"
          : "flat tape";

    let predictionSuffix = "";
    if (prediction) {
      const isHit =
        (prediction === "up" && selectedDelta > 0) ||
        (prediction === "down" && selectedDelta < 0);

      if (isHit) {
        const combo = streak + 1;
        const bonusCash = 8 * combo;
        const bonusScore = 35 + combo * 20;
        setStreak(combo);
        setBestStreak((current) => Math.max(current, combo));
        setCash((current) => current + bonusCash);
        setScore((current) => current + bonusScore);
        predictionSuffix = ` | Prediction hit +$${bonusCash}, +${bonusScore} XP`;

        void sendSingleEvent({
          gameId: GAME_ID,
          eventType: "prediction_hit",
          runId,
          valueNum: combo,
          metadata: {
            prediction,
            selected_delta: selectedDelta,
            bonus_cash: bonusCash,
          },
        });
      } else if (selectedDelta !== 0) {
        setStreak(0);
        predictionSuffix = " | Prediction missed";
        void sendSingleEvent({
          gameId: GAME_ID,
          eventType: "prediction_miss",
          runId,
          valueNum: selectedDelta,
          metadata: {
            prediction,
          },
        });
      }

      setPrediction(null);
    }

    setTurn((current) => current + 1);
    setPrices(nextPrices);
    setPriceChanges(nextChanges);
    setVolatility(volatilityKick);
    setPriceHistory((current) =>
      [...current, createHistoryPoint(turn + 1, nextPrices)].slice(-120),
    );
    setScore((current) => current + 5);

    const message = `${selectedLabel} ${direction} (${selectedDelta >= 0 ? "+" : ""}${selectedDelta}) on ${macroLabel}`;
    setLastEvent(message + predictionSuffix);
    addTicker(
      `Tick ${turn + 1}: ${macroLabel} -> ${selectedLabel} ${selectedDelta >= 0 ? "+" : ""}${selectedDelta}`,
    );

    void sendSingleEvent({
      gameId: GAME_ID,
      eventType: "price_shift",
      runId,
      valueNum: selectedDelta,
      metadata: {
        selected: selectedCommodity,
        macro_roll: macroRoll,
        volatility: volatilityKick,
        price_selected: nextPrices[selectedCommodity],
      },
    });

    const nextWorth =
      cash +
      COMMODITIES.reduce(
        (acc, item) => acc + inventory[item.id] * nextPrices[item.id],
        0,
      );
    void sendSingleEvent({
      gameId: GAME_ID,
      eventType: "pnl_tick",
      runId,
      valueNum: nextWorth,
      metadata: {
        turn: turn + 1,
        selected: selectedCommodity,
      },
    });

    void refreshSummary();
  };

  const executeTrade = (side: TradeSide, quantity: number) => {
    const unitPrice = prices[selectedCommodity];
    const selectedLabel =
      COMMODITIES.find((item) => item.id === selectedCommodity)?.label ??
      selectedCommodity;

    if (side === "buy") {
      const cost = quantity * unitPrice;
      if (cash < cost) {
        setLastEvent(`Insufficient cash for ${quantity} ${selectedLabel}.`);
        return;
      }

      setCash((current) => current - cost);
      setInventory((current) => ({
        ...current,
        [selectedCommodity]: current[selectedCommodity] + quantity,
      }));
      setScore((current) => current + quantity * 2);
      addTicker(`Bought ${quantity} ${selectedLabel} @ ${unitPrice}`);

      void sendSingleEvent({
        gameId: GAME_ID,
        eventType: "order_buy",
        runId,
        valueNum: quantity,
        metadata: {
          commodity: selectedCommodity,
          unit_price: unitPrice,
          total: cost,
          turn,
        },
      });
    } else {
      if (inventory[selectedCommodity] < quantity) {
        setLastEvent(`Not enough ${selectedLabel} inventory to sell.`);
        return;
      }

      const revenue = quantity * unitPrice;
      setCash((current) => current + revenue);
      setInventory((current) => ({
        ...current,
        [selectedCommodity]: current[selectedCommodity] - quantity,
      }));
      setScore((current) => current + quantity * 2);
      addTicker(`Sold ${quantity} ${selectedLabel} @ ${unitPrice}`);

      void sendSingleEvent({
        gameId: GAME_ID,
        eventType: "order_sell",
        runId,
        valueNum: quantity,
        metadata: {
          commodity: selectedCommodity,
          unit_price: unitPrice,
          total: revenue,
          turn,
        },
      });
    }

    if (lastTradeSide !== "none" && lastTradeSide !== side) {
      setRapidFlipCount((current) => current + 1);
    }

    setLastTradeSide(side);
    setLastEvent(
      `${side === "buy" ? "Bought" : "Sold"} ${quantity} ${selectedLabel}.`,
    );
  };

  const claimQuestReward = () => {
    if (!questReached || questClaimed) {
      return;
    }

    setQuestClaimed(true);
    setCash((current) => current + quest.reward);
    setScore((current) => current + 120);
    setLastEvent(`Quest complete. Reward +$${quest.reward} and +120 XP.`);
    addTicker(`Quest complete: ${quest.title}`);

    void sendSingleEvent({
      gameId: GAME_ID,
      eventType: "quest_complete",
      runId,
      valueNum: quest.targetNetWorth,
      metadata: {
        reward: quest.reward,
        turn,
      },
    });
  };

  const resetSession = () => {
    void sendSingleEvent({
      gameId: GAME_ID,
      eventType: "session_end",
      runId,
      valueNum: netWorth,
      metadata: {
        turns: turn,
        rapid_flip_count: rapidFlipCount,
      },
    });

    const initialPrices = createCommodityMap((item) => item.base);
    setRunId(createRunId());
    setTurn(0);
    setPrices(initialPrices);
    setPriceChanges(createCommodityMap(() => 0));
    setInventory(createCommodityMap(() => 0));
    setCash(1200);
    setVolatility(1);
    setSelectedCommodity("ice_core");
    setLastEvent("Market open. Press Tick Market to randomize all prices.");
    setRapidFlipCount(0);
    setLastTradeSide("none");
    setPrediction(null);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setQuest(createQuest());
    setQuestClaimed(false);
    setTickerFeed(["Opening bell: cold demand stable, spreads are tight."]);
    setPriceHistory([createHistoryPoint(0, initialPrices)]);
  };

  const eventCount = (type: string) => summary?.totalsByType[type] ?? 0;

  return (
    <main>
      <div className="game-shell space-y-5">
        <header className="game-card p-5 md:p-6">
          <p className="muted text-xs font-black uppercase tracking-[0.24em]">
            Trading Simulation
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <h1 className="flex items-center gap-2 text-3xl font-black uppercase tracking-[0.08em] md:text-4xl">
              <Snowflake className="size-8" /> Blizzard Market
            </h1>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={refreshSummary}
                className="game-button"
                type="button"
              >
                <RefreshCw className="mr-1 inline size-4" /> Refresh
              </button>
            </div>
          </div>
          <p className="muted mt-2 text-sm font-semibold">
            Tick the market to randomize every commodity. Track price curves per
            tick and trade accordingly.
          </p>
        </header>

        <section className="grid gap-5 xl:grid-cols-[0.95fr_1.25fr]">
          <div className="game-card p-5 md:p-6">
            <h2 className="flex items-center gap-2 text-xl font-black uppercase tracking-[0.08em]">
              <Wallet className="size-5" /> Trader Console
            </h2>

            <div className="stat-grid mt-4">
              <div className="stat-tile">
                <p className="muted text-xs font-black uppercase">Turn</p>
                <p className="text-3xl font-black">{turn}</p>
              </div>
              <div className="stat-tile">
                <p className="muted text-xs font-black uppercase">Cash</p>
                <p className="text-3xl font-black">{cash}</p>
              </div>
              <div className="stat-tile">
                <p className="muted text-xs font-black uppercase">Net Worth</p>
                <p className="text-3xl font-black">{Math.round(netWorth)}</p>
              </div>
              <div className="stat-tile">
                <p className="muted text-xs font-black uppercase">Volatility</p>
                <p className="text-3xl font-black">x{volatility}</p>
              </div>
              <div className="stat-tile">
                <p className="muted text-xs font-black uppercase">Score</p>
                <p className="text-3xl font-black">{score}</p>
              </div>
              <div className="stat-tile">
                <p className="muted text-xs font-black uppercase">Streak</p>
                <p className="text-3xl font-black">{streak}</p>
              </div>
            </div>

            <div className="stat-tile mt-4">
              <p className="text-sm font-black uppercase tracking-[0.08em]">
                Selected Contract
              </p>
              <p className="muted mt-1 text-sm">
                {
                  COMMODITIES.find((item) => item.id === selectedCommodity)
                    ?.label
                }
              </p>
              <div className="mt-2 flex gap-3 text-sm font-black">
                <span>Price: {selectedPrice}</span>
                <span>Inventory: {selectedInventory}</span>
                <span
                  className={
                    priceChanges[selectedCommodity] >= 0 ? "bm-up" : "bm-down"
                  }
                >
                  {priceChanges[selectedCommodity] >= 0 ? "+" : ""}
                  {priceChanges[selectedCommodity]}
                </span>
              </div>
            </div>

            <div className="bm-gamify mt-4">
              <div className="bm-gamify-card">
                <p className="text-sm font-black uppercase tracking-[0.08em]">
                  Prediction Challenge
                </p>
                <p className="muted mt-1 text-xs">
                  Predict next tick direction for the selected contract.
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    className={`game-button ${prediction === "up" ? "bm-pred-active" : ""}`}
                    onClick={() => setPrediction("up")}
                  >
                    <ArrowUp className="mr-1 inline size-4" /> Predict Up
                  </button>
                  <button
                    type="button"
                    className={`game-button ${prediction === "down" ? "bm-pred-active" : ""}`}
                    onClick={() => setPrediction("down")}
                  >
                    <ArrowDown className="mr-1 inline size-4" /> Predict Down
                  </button>
                </div>
                <p className="muted mt-2 text-xs">
                  Active:{" "}
                  {prediction ? (prediction === "up" ? "Up" : "Down") : "None"}{" "}
                  | Best streak: {bestStreak}
                </p>
              </div>

              <div className="bm-gamify-card">
                <p className="text-sm font-black uppercase tracking-[0.08em]">
                  Session Quest
                </p>
                <p className="muted mt-1 text-xs">{quest.title}</p>
                <p className="mt-2 text-sm font-black">
                  Target: {quest.targetNetWorth} | Reward: ${quest.reward}
                </p>
                <p
                  className={`mt-1 text-xs font-semibold ${questReached ? "bm-up" : "muted"}`}
                >
                  Progress:{" "}
                  {Math.round((netWorth / quest.targetNetWorth) * 100)}%
                </p>
                <button
                  type="button"
                  className="game-button mt-2"
                  onClick={claimQuestReward}
                  disabled={!questReached || questClaimed}
                >
                  {questClaimed ? "Reward Claimed" : "Claim Reward"}
                </button>
              </div>
            </div>

            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <button
                onClick={() => executeTrade("buy", 1)}
                className="game-button"
                type="button"
              >
                <ArrowUp className="mr-1 inline size-4" /> Buy 1
              </button>
              <button
                onClick={() => executeTrade("buy", 5)}
                className="game-button"
                type="button"
              >
                <ArrowUp className="mr-1 inline size-4" /> Stake Buy 5
              </button>
              <button
                onClick={() => executeTrade("sell", 1)}
                className="game-button"
                type="button"
              >
                <ArrowDown className="mr-1 inline size-4" /> Sell 1
              </button>
              <button
                onClick={() => executeTrade("sell", 5)}
                className="game-button"
                type="button"
              >
                <ArrowDown className="mr-1 inline size-4" /> Sell 5
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                onClick={tickMarket}
                className="game-button"
                type="button"
              >
                <Coins className="mr-1 inline size-4" /> Tick Market
              </button>
              <button
                onClick={resetSession}
                className="game-button"
                type="button"
              >
                New Session
              </button>
            </div>

            <p className="bm-event mt-4 text-sm font-semibold">{lastEvent}</p>
          </div>

          <aside className="game-card p-5 md:p-6">
            <h2 className="flex items-center justify-between gap-2 text-xl font-black uppercase tracking-[0.08em]">
              <span className="flex items-center gap-2">
                <TrendingUp className="size-5" /> Exchange Floor
              </span>
              <span
                className="bm-rank-chip"
                style={{ borderColor: rank.color, color: rank.color }}
              >
                {rank.label}
              </span>
            </h2>

            <div className="bm-chart-card mt-4">
              <PriceHistory
                history={priceHistory}
                selected={selectedCommodity}
              />
            </div>

            <div className="bm-change-grid mt-3">
              {COMMODITIES.map((commodity) => {
                const delta = priceChanges[commodity.id];
                return (
                  <div key={`delta-${commodity.id}`} className="bm-change-card">
                    <p className="muted text-[11px] font-black uppercase">
                      {commodity.short} tick change
                    </p>
                    <p
                      className={
                        delta >= 0
                          ? "bm-up text-lg font-black"
                          : "bm-down text-lg font-black"
                      }
                    >
                      {delta >= 0 ? "+" : ""}
                      {delta}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 space-y-2">
              {COMMODITIES.map((commodity) => {
                const selected = commodity.id === selectedCommodity;
                const delta = priceChanges[commodity.id];
                return (
                  <button
                    key={commodity.id}
                    type="button"
                    className={`bm-item-row ${selected ? "bm-item-row-active" : ""}`}
                    onClick={() => setSelectedCommodity(commodity.id)}
                  >
                    <div className="bm-item-left">
                      <span
                        className="bm-dot"
                        style={{ background: commodity.color }}
                      />
                      <span className="font-black">{commodity.label}</span>
                    </div>
                    <div className="bm-item-right">
                      <span className="font-black">{prices[commodity.id]}</span>
                      <span className={delta >= 0 ? "bm-up" : "bm-down"}>
                        {delta >= 0 ? "+" : ""}
                        {delta}
                      </span>
                      <span className="muted text-xs">
                        inv {inventory[commodity.id]}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>
        </section>

        <section className="game-card p-5 md:p-6">
          <h2 className="flex items-center gap-2 text-xl font-black uppercase tracking-[0.08em]">
            <TrendingUp className="size-5" /> Market Telemetry
          </h2>

          <div className="stat-grid mt-4">
            <div className="stat-tile">
              <p className="muted text-xs font-black uppercase">Buys</p>
              <p className="text-2xl font-black">{eventCount("order_buy")}</p>
            </div>
            <div className="stat-tile">
              <p className="muted text-xs font-black uppercase">Sells</p>
              <p className="text-2xl font-black">{eventCount("order_sell")}</p>
            </div>
            <div className="stat-tile">
              <p className="muted text-xs font-black uppercase">Price Shifts</p>
              <p className="text-2xl font-black">{eventCount("price_shift")}</p>
            </div>
            <div className="stat-tile">
              <p className="muted text-xs font-black uppercase">Rapid Flips</p>
              <p className="text-2xl font-black">{rapidFlipCount}</p>
            </div>
            <div className="stat-tile">
              <p className="muted text-xs font-black uppercase">Sessions</p>
              <p className="text-2xl font-black">
                {eventCount("session_start")}
              </p>
            </div>
            <div className="stat-tile">
              <p className="muted text-xs font-black uppercase">Latest</p>
              <p className="text-sm font-black">
                {summary?.latestEventTs ? "Synced" : "No data"}
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-3 lg:grid-cols-[1fr_1fr]">
            <div className="stat-tile">
              <p className="text-sm font-black uppercase tracking-[0.08em]">
                Risk Signal
              </p>
              <p className="muted mt-2 text-sm">
                {rapidFlipCount > 4 ? (
                  <>
                    <TrendingDown className="mr-1 inline size-3.5" />{" "}
                    manipulation signal rising
                  </>
                ) : (
                  <>
                    <TrendingUp className="mr-1 inline size-3.5" /> normal risk
                    profile
                  </>
                )}
              </p>
            </div>

            <div className="stat-tile">
              <p className="text-sm font-black uppercase tracking-[0.08em]">
                Market Tape
              </p>
              <div className="mt-2 space-y-1">
                {tickerFeed.map((line, index) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: Consecutive market updates can share the same text.
                  <p key={`${line}-${index}`} className="muted text-sm">
                    {line}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
