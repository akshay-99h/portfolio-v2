import { type Box, curve, fit, type Line, morph, paint, shape } from "./line";
import type { ShapeName } from "./line-shapes";

/** When each shape arrives. One unit of time is one chapter. */
const STEPS: {
  to: ShapeName;
  chapter: number;
  from: number;
  until: number;
  breaks: boolean;
}[] = [
  { to: "tangle", chapter: 0, from: 0.03, until: 0.3, breaks: true },
  { to: "bulb", chapter: 0, from: 0.33, until: 0.56, breaks: false },
  ...(["cube", "screens", "receipt", "dashboard", "review"] as const).map(
    (to, index) => ({
      to,
      chapter: index + 1,
      from: index + 0.86,
      until: index + 1.36,
      breaks: true,
    }),
  ),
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
      morph(lines[step], lines[step + 1], t, breaks ? size * 0.4 : 0),
      { width: Math.max(2.2, size * 0.007) },
    );
  }

  function measure() {
    const sized = fit(canvas);
    context = sized.context;
    const outer = canvas.getBoundingClientRect();
    const inner = board.getBoundingClientRect();
    // Offsets ignore the scaling that chapters have while they fade.
    const boxes = Array.from(
      board.querySelectorAll<HTMLElement>("[data-chapter]"),
      (chapter): Box => ({
        x: inner.left - outer.left + chapter.offsetLeft,
        y: inner.top - outer.top + chapter.offsetTop,
        size: chapter.offsetWidth,
      }),
    );
    size = boxes[0].size;
    lines = [
      horizon(sized.width, sized.height),
      ...STEPS.map(({ to, chapter }) => shape(to, boxes[chapter])),
    ];
    draw();
  }

  const observer = new ResizeObserver(measure);
  observer.observe(canvas);
  observer.observe(board);
  measure();
  return { draw, stop: () => observer.disconnect() };
}
