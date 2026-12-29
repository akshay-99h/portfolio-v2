import { type Box, curve, fit, type Line, morph, paint, shape } from "./line";
import type { ShapeName } from "./line-shapes";

/** When each shape arrives. One unit of time is one chapter. */
const STEPS: { to: ShapeName; from: number; until: number; breaks: boolean }[] =
  [
    { to: "tangle", from: 0.03, until: 0.32, breaks: true },
    { to: "bulb", from: 0.36, until: 0.62, breaks: false },
    { to: "cube", from: 0.93, until: 1.44, breaks: true },
    { to: "screens", from: 1.93, until: 2.44, breaks: true },
    { to: "receipt", from: 2.93, until: 3.44, breaks: true },
    { to: "dashboard", from: 3.93, until: 4.44, breaks: true },
    { to: "review", from: 4.93, until: 5.44, breaks: true },
  ];

/** The planet's edge, using the same circle as the sky shader. */
function horizon(width: number, height: number): Line {
  const aspect = width / height;
  const radius = 2.1 + 0.5 * aspect;
  return curve((t) => {
    const x = (t * 1.1 - 0.55) * aspect;
    const y = 0.2 - radius + Math.sqrt(radius * radius - x * x);
    return [(x / aspect + 0.5) * width, (1 - y) * height];
  });
}

/** Draws the line for any moment of the story, forwards or backwards. */
export function createStoryLine(canvas: HTMLCanvasElement, board: HTMLElement) {
  let context: CanvasRenderingContext2D | null = null;
  let lines: Line[] = [];
  let size = 0;
  let now = 0;

  function draw(time = now) {
    now = time;
    if (!context) return;
    let step = 0;
    while (step < STEPS.length - 1 && time >= STEPS[step + 1].from) step++;
    const { from, until, breaks } = STEPS[step];
    const t = Math.min(1, Math.max(0, (time - from) / (until - from)));
    paint(
      context,
      morph(lines[step], lines[step + 1], t, breaks ? size * 0.62 : 0),
      { width: Math.max(2.2, size * 0.0062) },
    );
  }

  function measure() {
    const sized = fit(canvas);
    context = sized.context;
    const outer = canvas.getBoundingClientRect();
    const inner = board.getBoundingClientRect();
    size = inner.width;
    const box: Box = {
      x: inner.left - outer.left,
      y: inner.top - outer.top,
      size,
    };
    lines = [
      horizon(sized.width, sized.height),
      ...STEPS.map(({ to }) => shape(to, box)),
    ];
    draw();
  }

  const observer = new ResizeObserver(measure);
  observer.observe(canvas);
  observer.observe(board);
  measure();
  return { draw, stop: () => observer.disconnect() };
}
