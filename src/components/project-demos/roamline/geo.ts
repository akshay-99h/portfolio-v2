// From the Roamline renderer (map-visualizer/lib/geo.ts).
// Spherical geometry helpers. All distances in km, angles in degrees.

const R = 6371;
const D2R = Math.PI / 180;

export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const dLat = (lat2 - lat1) * D2R;
  const dLng = (lng2 - lng1) * D2R;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * D2R) * Math.cos(lat2 * D2R) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

/**
 * Great-circle interpolation (slerp) between two coordinates.
 * Returns [lat, lng]. Handles antimeridian crossings correctly because the
 * math happens on the unit sphere, not in lat/lng space.
 */
export function slerp(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
  f: number,
): [number, number] {
  const p1 = toVec(lat1, lng1);
  const p2 = toVec(lat2, lng2);
  const dot = Math.min(
    1,
    Math.max(-1, p1[0] * p2[0] + p1[1] * p2[1] + p1[2] * p2[2]),
  );
  const omega = Math.acos(dot);
  if (omega < 1e-9)
    return [
      lat1 + (lat2 - lat1) * f,
      lat1 === lat2 && lng1 === lng2 ? lng1 : lerpLng(lng1, lng2, f),
    ];
  const so = Math.sin(omega);
  const a = Math.sin((1 - f) * omega) / so;
  const b = Math.sin(f * omega) / so;
  const x = a * p1[0] + b * p2[0];
  const y = a * p1[1] + b * p2[1];
  const z = a * p1[2] + b * p2[2];
  return [Math.asin(z) / D2R, Math.atan2(y, x) / D2R];
}

function toVec(lat: number, lng: number): [number, number, number] {
  const la = lat * D2R;
  const lo = lng * D2R;
  return [
    Math.cos(la) * Math.cos(lo),
    Math.cos(la) * Math.sin(lo),
    Math.sin(la),
  ];
}

/** Interpolate longitude along the shortest arc (handles the date line). */
export function lerpLng(a: number, b: number, f: number): number {
  let d = b - a;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  const out = a + d * f;
  return out > 180 ? out - 360 : out < -180 ? out + 360 : out;
}
