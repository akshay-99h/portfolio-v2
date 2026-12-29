import { SHAPES, type ShapeName } from "./line-shapes";

/** The line is always the same pieces, so any shape can become any other. */
const PIECES = 64;
const STEPS = 12;
const STRIDE = (STEPS + 1) * 2;
const SIZE = PIECES * STRIDE;

export type Line = Float32Array;
export type Box = { x: number; y: number; size: number };

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (value: number) => value * value * (3 - 2 * value);

/** A fixed, even spread of random numbers: every visit breaks the same way. */
function noise(index: number, salt: number) {
  const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

const traced = new Map<ShapeName, Line>();

function trace(name: ShapeName): Line {
  const known = traced.get(name);
  if (known) return known;

  const paths = SHAPES[name].map((d) => {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", d);
    return { path, length: path.getTotalLength(), pieces: 1 };
  });
  // Give each spare piece to whichever stroke has the longest pieces.
  for (let spare = PIECES - paths.length; spare > 0; spare--) {
    paths.reduce((a, b) => (b.length / b.pieces > a.length / a.pieces ? b : a))
      .pieces++;
  }

  const line = new Float32Array(SIZE);
  let at = 0;
  for (const { path, length, pieces } of paths) {
    for (let piece = 0; piece < pieces; piece++) {
      for (let step = 0; step <= STEPS; step++) {
        const point = path.getPointAtLength(
          ((piece + step / STEPS) / pieces) * length,
        );
        line[at++] = point.x;
        line[at++] = point.y;
      }
    }
  }
  traced.set(name, line);
  return line;
}

export function shape(name: ShapeName, box: Box): Line {
  return trace(name).map(
    (value, index) => (index % 2 ? box.y : box.x) + (value / 100) * box.size,
  );
}

/** Any curve that can be written as a function of 0 to 1. */
export function curve(at: (t: number) => [number, number]): Line {
  const line = new Float32Array(SIZE);
  for (let index = 0; index < SIZE / 2; index++) {
    const piece = Math.floor(index / (STEPS + 1));
    const step = index % (STEPS + 1);
    const [x, y] = at((piece + step / STEPS) / PIECES);
    line[index * 2] = x;
    line[index * 2 + 1] = y;
  }
  return line;
}

/** Neighbouring pieces that stay together when the line breaks. */
const SHARDS = (() => {
  const shards: { start: number; end: number }[] = [];
  for (let start = 0; start < PIECES; ) {
    const length = 1 + Math.floor(noise(shards.length, 7) ** 1.6 * 5);
    const end = Math.min(PIECES, start + length);
    shards.push({ start, end });
    start = end;
  }
  return shards;
})();

/** Throws one shard outwards and spins it around its middle. */
function scatter(line: Line, shard: number, amount: number, reach: number) {
  if (amount <= 0) return;
  const start = SHARDS[shard].start * STRIDE;
  const end = SHARDS[shard].end * STRIDE;
  const middle = start + (((end - start) >> 2) << 1);
  const cx = line[middle];
  const cy = line[middle + 1];
  const angle = noise(shard, 1) * Math.PI * 2;
  const distance = (0.2 + noise(shard, 2) * 0.8) * reach * amount;
  const dx = Math.cos(angle) * distance;
  const dy = Math.sin(angle) * distance * 0.8;
  const turn = (noise(shard, 3) - 0.5) * Math.PI * 1.7 * amount;
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  for (let index = start; index < end; index += 2) {
    const x = line[index] - cx;
    const y = line[index + 1] - cy;
    line[index] = cx + x * cos - y * sin + dx;
    line[index + 1] = cy + x * sin + y * cos + dy;
  }
}

/** Moves between two lines. With a reach, the line breaks on the way. */
export function morph(from: Line, to: Line, t: number, reach: number): Line {
  if (t <= 0) return from;
  if (t >= 1) return to;
  const line = new Float32Array(SIZE);
  const lag = reach > 0 ? 0.35 : 0;
  SHARDS.forEach(({ start, end }, shard) => {
    const local = clamp(t * (1 + lag) - (start / PIECES) * lag);
    const travel = smooth(smooth(local));
    for (let index = start * STRIDE; index < end * STRIDE; index++)
      line[index] = from[index] + (to[index] - from[index]) * travel;
    scatter(line, shard, Math.sin(Math.PI * local) ** 1.3, reach);
  });
  return line;
}

/** Joins a broken line, one shard after the next, as t goes from 0 to 1. */
export function gather(to: Line, t: number, reach: number): Line {
  if (t >= 1) return to;
  const line = to.slice();
  const lag = 1.6;
  SHARDS.forEach(({ start }, shard) => {
    const local = clamp(t * (1 + lag) - (start / PIECES) * lag);
    scatter(line, shard, 1 - smooth(local), reach);
  });
  return line;
}

export function fit(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d");
  const { clientWidth: width, clientHeight: height } = canvas;
  const ratio = Math.min(window.devicePixelRatio, 2);
  canvas.width = Math.max(1, Math.round(width * ratio));
  canvas.height = Math.max(1, Math.round(height * ratio));
  context?.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { context, width, height };
}

export function paint(
  context: CanvasRenderingContext2D,
  line: Line,
  { width = 3, color = "#ff8757", glow = 0.2 } = {},
) {
  context.clearRect(0, 0, context.canvas.width, context.canvas.height);
  context.beginPath();
  for (let index = 0; index < SIZE; index += 2) {
    if (index % STRIDE === 0) context.moveTo(line[index], line[index + 1]);
    else context.lineTo(line[index], line[index + 1]);
  }
  context.lineCap = "round";
  context.lineJoin = "round";
  context.strokeStyle = color;
  if (glow > 0) {
    context.globalAlpha = glow;
    context.lineWidth = width * 4;
    context.stroke();
  }
  context.globalAlpha = 1;
  context.lineWidth = width;
  context.stroke();
}
