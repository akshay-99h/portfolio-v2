import { haversineKm, slerp } from "./geo.ts";

export const stops = [
  { name: "Greater Noida", date: "3 Jan", lat: 28.607, lng: 77.437 },
  { name: "Jaipur", date: "29 Jan", lat: 26.9124, lng: 75.7873 },
  { name: "Mumbai", date: "15 Mar", lat: 19.076, lng: 72.8777 },
  { name: "Kochi", date: "5 Jun", lat: 9.93, lng: 76.27 },
  { name: "Dubai", date: "19 Oct", lat: 25.2048, lng: 55.2708 },
];
export const lastStop = stops.length - 1;
export const tripDuration = 12_000;

const lengths = stops
  .slice(1)
  .map(({ lat, lng }, i) => haversineKm(stops[i].lat, stops[i].lng, lat, lng));
const distances = [0];
for (const length of lengths)
  distances.push(distances[distances.length - 1] + length);

export function positionAt(progress: number) {
  const step = Math.max(0, Math.min(lastStop, progress));
  const index = Math.min(Math.floor(step), lastStop - 1);
  const from = stops[index];
  const to = stops[index + 1];
  const t = step - index;
  const fraction = t * t * (3 - 2 * t);
  const [lat, lng] = slerp(from.lat, from.lng, to.lat, to.lng, fraction);
  return {
    lat,
    lng,
    distance: distances[index] + fraction * lengths[index],
    current: Math.floor(step),
    label: Number.isInteger(step)
      ? stops[step].name
      : `${from.name} → ${to.name}`,
  };
}
