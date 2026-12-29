const palettes = {
  reference: {
    wall: ["#e2e9e9", "#9caeb5"],
    surface: "#e3e8e7",
    plinth: "#becfcc",
    ceramic: ["#9caec6", "#33456c"],
    opening: "#455679",
  },
  output: {
    wall: ["#f2e5d5", "#b79886"],
    surface: "#dac2a9",
    plinth: "#c5a98f",
    ceramic: ["#dca27e", "#9f552f"],
    opening: "#804123",
  },
};

// Adapted from Patchbay’s local sample artwork. Draw at the selected output resolution.
export function sampleArtwork(
  canvas: HTMLCanvasElement,
  treatment: keyof typeof palettes,
  scale: number,
) {
  const size = 480;
  canvas.height = canvas.width = size * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.scale(scale, scale);

  const palette = palettes[treatment];
  const backdrop = ctx.createLinearGradient(30, 10, size, size);
  backdrop.addColorStop(0, palette.wall[0]);
  backdrop.addColorStop(1, palette.wall[1]);
  ctx.fillStyle = backdrop;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = palette.plinth;
  ctx.fillRect(0, 363, size, 117);
  ctx.fillStyle = palette.surface;
  ctx.fillRect(0, 330, size, 33);

  ctx.save();
  ctx.fillStyle = "rgb(35 29 23 / 20%)";
  ctx.filter = "blur(12px)";
  ctx.beginPath();
  ctx.ellipse(274, 344, 104, 20, -0.07, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const glaze = ctx.createLinearGradient(146, 178, 314, 320);
  glaze.addColorStop(0, palette.ceramic[0]);
  glaze.addColorStop(1, palette.ceramic[1]);
  ctx.fillStyle = glaze;
  ctx.beginPath();
  ctx.moveTo(178, 143);
  ctx.bezierCurveTo(177, 193, 139, 200, 142, 253);
  ctx.bezierCurveTo(141, 305, 150, 343, 229, 345);
  ctx.bezierCurveTo(305, 345, 316, 306, 315, 253);
  ctx.bezierCurveTo(316, 199, 280, 192, 279, 143);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = palette.ceramic[0];
  ctx.beginPath();
  ctx.ellipse(228.5, 144, 51, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = palette.opening;
  ctx.beginPath();
  ctx.ellipse(228.5, 144, 42, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
}
