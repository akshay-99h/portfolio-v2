import { lastStop, positionAt, stops } from "./trip";

const width = 800;
const height = 520;
const units = 16;
const x = (lng: number) => (lng - 44) * units;
const y = (lat: number) => (37 - lat) * units;

// Hand-drawn coastline in longitude / latitude. No tile server or location
// permission is needed for either the preview or the exported film.
const coast = [
  "M42 39 H96 V16 L94 16 93 19 92 20.7 91.5 22.4 90.8 21.8 90.4 22.3 90 21.8 89.7 22 89 21.6 88.4 21.55 87.9 21.8 86.9 21.5 86.65 20.8 86.8 20.3 85.3 19.55 84.2 18.4 83.35 17.7 82.25 17 82.2 16.55 81.5 16.4 80.95 15.7 80.3 15.8 80 14.7 80.32 13.5 80.2 12.5 79.8 11.65 79.86 10.3 79.35 10.26 78.98 9.4 79.34 9.3 78.3 9.1 78 8.35 77.55 8.07 76.95 8.35 76.35 9.3 76.18 10.3 75 12 74.55 13 74.1 14.8 73.75 15.5 73.3 16.6 73 18 72.8 19 72.71 19.8 72.91 20.4 72.57 21.4 72.6 22.2 72.2 21.9 72.09 21.2 71 20.74 70.05 21.1 68.96 22.25 69.1 22.5 70.1 22.42 70.4 22.92 69.68 22.76 68.5 23.25 68.4 23.68 67.3 23.9 66.94 24.8 66.55 25.43 66.1 25.5 65 25.2 64.24 25.23 62.5 25.1 61.1 25.12 60.46 25.38 58.94 25.57 57.7 25.7 57.06 26.7 56.4 27.15 55.61 26.97 54.66 26.53 53.5 26.8 52.11 27.76 51.3 27.86 50.55 28.96 49.74 30.1 48.52 30.4 48.16 29.46 48.7 28.55 49.3 27.6 50.1 26.9 50.26 26.1 50.81 25.15 51 26.15 51.42 26.1 51.61 25.31 51.5 24.56 52 24.1 53 24.1 54.35 24.43 55.27 25.2 56.32 26.45 56.36 25.25 56.82 24.4 57.9 23.8 58.8 23.45 59.8 22.54 59.48 22 58.43 20.5 57.8 20.33 57.69 19.3 56.43 18.74 55.7 17.93 55 17.1 53.5 16.8 52.15 15.62 51.2 15 49.1 14.5 48.36 13.92 46 13.34 44.8 12.72 43 12.9 Z",
  "M79.9 9.77 L80.54 9.62 81.32 8.24 81.82 7.57 81.73 6.41 80.45 5.93 79.95 6.33 79.7 7.93 Z",
  "M42 11 L44 10.47 45.26 10.57 46.58 10.74 48 11.1 50.18 11.56 51.35 11.9 50.9 10 49.9 7.65 47.8 4.7 45 1 H42 Z",
].join(" ");

function background(ctx: CanvasRenderingContext2D) {
  const sea = ctx.createLinearGradient(0, 0, 0, height);
  sea.addColorStop(0, "#123646");
  sea.addColorStop(1, "#081f32");
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  ctx.translate(x(0), y(0));
  ctx.scale(units, -units);
  const shore = new Path2D(coast);
  for (const line of [2.8, 1.5, 0.7, 0.32, 0.08]) {
    ctx.strokeStyle = line === 0.08 ? "#94d2c5" : "rgba(75,183,190,.16)";
    ctx.lineWidth = line;
    ctx.lineJoin = "round";
    ctx.stroke(shore);
  }
  const land = ctx.createLinearGradient(66, 36, 74, 8);
  land.addColorStop(0, "#285354");
  land.addColorStop(1, "#18635f");
  ctx.fillStyle = land;
  ctx.fill(shore);
  ctx.strokeStyle = "#67b6ba70";
  ctx.lineWidth = 0.095;
  ctx.stroke(
    new Path2D(
      "M79 32 Q77 30 78.4 28 T81 25.3 Q84 25 85.1 25.5 T88 24 L88.4 21.6 M78.4 28 L77.33 28.7 77.5 27.2 81 25.3 M80 33 Q76 37 73.5 34 L71.8 33 70.9 30.5 70.2 29 68.25 27.7 68.5 25.7 67.7 24 M81 23.5 Q76.5 21.7 72.6 21.9 M74.6 19.9 Q78 19 82.2 16.5 M74.15 16.46 Q77 17.55 80.8 15.77",
    ),
  );
  ctx.restore();
  ctx.strokeStyle = "#b9ede818";
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  for (let i = 0; i <= 95; i += 5) {
    ctx.moveTo(x(i), 0);
    ctx.lineTo(x(i), height);
    ctx.moveTo(0, y(i));
    ctx.lineTo(width, y(i));
  }
  ctx.stroke();
  ctx.fillStyle = "#acd9d88c";
  ctx.textAlign = "center";
  ctx.font = "italic 18px Georgia, serif";
  ctx.fillText("Arabian Sea", x(64), y(11));
  ctx.fillText("Bay of Bengal", x(87), y(13));
  ctx.font = "500 14px system-ui";
  ctx.fillText("I  N  D  I  A", x(81), y(22));
}

const segments = 64;
const route = Array.from({ length: lastStop * segments + 1 }, (_, i) =>
  positionAt(i / segments),
);

export function createRenderer(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  const terrain = document.createElement("canvas");
  terrain.width = canvas.width;
  terrain.height = canvas.height;
  const base = terrain.getContext("2d");
  if (!ctx || !base) return null;
  base.scale(terrain.width / width, terrain.height / height);
  background(base);
  return (progress: number, follow: boolean) => {
    const point = positionAt(progress);
    const zoom = follow ? 1.7 : 1;
    const offset = (size: number, center: number) =>
      Math.min(0, Math.max(size * (1 - zoom), size / 2 - center * zoom));
    const left = offset(width, x(point.lng));
    const top = offset(height, y(point.lat));
    const xx = (longitude: number) => left + zoom * x(longitude);
    const yy = (latitude: number) => top + zoom * y(latitude);
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.drawImage(terrain, left, top, width * zoom, height * zoom);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const completed of [false, true]) {
      ctx.beginPath();
      ctx.strokeStyle = completed ? "#ffbb76" : "#dbf4eeab";
      ctx.lineWidth = completed ? 4.4 : 2.2;
      ctx.setLineDash(completed ? [] : [5, 8]);
      const end = completed
        ? Math.floor(progress * segments)
        : route.length - 1;
      for (let i = 0; i <= end; i++)
        ctx.lineTo(xx(route[i].lng), yy(route[i].lat));
      if (completed) ctx.lineTo(xx(point.lng), yy(point.lat));
      ctx.stroke();
    }
    const dot = (lng: number, lat: number, radius: number, color: string) => {
      ctx.beginPath();
      ctx.arc(xx(lng), yy(lat), radius, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    };
    for (const [i, stop] of stops.entries()) {
      dot(stop.lng, stop.lat, 8, "#0a2930");
      dot(stop.lng, stop.lat, 5, i <= progress ? "#ffbb76" : "#d8efea");
      const right = i === 0 || i === 3 || i === 4;
      ctx.textAlign = right ? "left" : "right";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#0b282bea";
      ctx.fillStyle = "#fff";
      ctx.font = "600 21px system-ui";
      const tx = xx(stop.lng) + (right ? 19 : -19),
        ty = yy(stop.lat) + 6;
      ctx.strokeText(stop.name, tx, ty);
      ctx.fillText(stop.name, tx, ty);
    }
    dot(point.lng, point.lat, 18, "#ffbf654f");
    dot(point.lng, point.lat, 10, "#fff");
    dot(point.lng, point.lat, 7, "#f58b37");
    const shade = ctx.createLinearGradient(0, height - 76, 0, height);
    shade.addColorStop(0, "#05141c00");
    shade.addColorStop(1, "#05141cde");
    ctx.fillStyle = shade;
    ctx.fillRect(0, height - 76, width, 76);
    ctx.fillStyle = "#fff";
    ctx.font = "600 19px system-ui";
    ctx.textAlign = "left";
    ctx.fillText("ROAMLINE   /   2026", 24, height - 21);
    ctx.textAlign = "right";
    ctx.fillText(
      `${Math.round(point.distance).toLocaleString("en-US")} km`,
      width - 24,
      height - 21,
    );
  };
}
