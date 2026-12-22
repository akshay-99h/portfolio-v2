export type Point = { x: number; z: number };
type Clearance = (x: number, z: number) => boolean;

export function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

// Check along the segment as well as at its ends. In particular, diagonals
// between two free cells can cut across the corner of a building.
export function clearLine(
  a: Point,
  b: Point,
  clear: Clearance,
  spacing = 0.12,
) {
  const count = Math.max(1, Math.ceil(distance(a, b) / spacing));
  for (let i = 1; i <= count; i++) {
    const t = i / count;
    if (!clear(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t)) return false;
  }
  return true;
}

type Cell = Point & {
  cost: number;
  rank: number;
  parent?: Cell;
};

function simplify(cell: Cell, end: Point, clear: Clearance) {
  const points = [end];
  let next = end;
  let cursor = cell;
  while (cursor.parent) {
    if (!clearLine(cursor.parent, next, clear, 0.11)) {
      next = { x: cursor.x, z: cursor.z };
      points.push(next);
    }
    cursor = cursor.parent;
  }
  return points.reverse();
}

// Weighted A* on a grid relative to the player, with exact, off-grid endpoints.
// Only explore reachable cells. Bound the search for disconnected shores.
export function pathTo(
  start: Point,
  end: Point,
  clear: Clearance,
): Point[] | null {
  if (!clear(end.x, end.z)) return null;
  if (clearLine(start, end, clear, 0.11)) return [end];
  const size = distance(start, end) < 18 ? 0.45 : 1.5;
  const queue: Cell[] = [{ x: start.x, z: start.z, cost: 0, rank: 0 }];
  const seen = new Map<number, number>();
  let budget = 2200;
  while (queue.length && budget-- > 0) {
    const current = queue.pop();
    if (!current) break;
    if (
      distance(current, end) < size * 2 &&
      clearLine(current, end, clear, 0.11)
    )
      return simplify(current, end, clear);
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        if (!i && !j) continue;
        const x = current.x + i * size,
          z = current.z + j * size;
        const key =
          Math.round((x - start.x) / size) * 2048 +
          Math.round((z - start.z) / size);
        const cost = current.cost + (i && j ? Math.SQRT2 : 1) * size;
        if ((seen.get(key) ?? Infinity) <= cost) continue;
        if (!clear(x, z)) {
          seen.set(key, 0);
          continue;
        }
        if (!clearLine(current, { x, z }, clear, 0.12)) continue;
        seen.set(key, cost);
        const rank = cost + 1.6 * distance({ x, z }, end);
        let low = 0,
          high = queue.length;
        while (low < high) {
          const mid = (low + high) >>> 1;
          if (queue[mid].rank > rank) low = mid + 1;
          else high = mid;
        }
        queue.splice(low, 0, { x, z, cost, rank, parent: current });
      }
    }
  }
  return null;
}

// Long cross-island searches need to aim at bridge entrances, not at a
// destination on the far side of the water. Visit them in travel order.
export function islandPath(start: Point, end: Point, clear: Clearance) {
  const via: Point[] = [];
  const city = (p: Point) => p.z < -49;
  const airport = (p: Point) => p.x > 169;
  const cape = (p: Point) => p.x < -102;
  const crossing = { x: 0, z: -49 };
  const east = { x: 169, z: -103 };
  const west = { x: -102, z: -128 };
  if (airport(start) && !airport(end)) via.push(east);
  if (cape(start) && !cape(end)) via.push(west);
  // The arcade shore nearly touches the observatory. Cross the campus
  // causeway instead of treating that thin channel as a drivable shortcut.
  const campus = { x: 0, z: -5.75 };
  const south = (p: Point) => p.z > campus.z || (p.x > 9.5 && p.z > -22);
  if (south(start) && !south(end)) via.push(campus);
  if (city(start) !== city(end)) via.push(crossing);
  if (south(end) && !south(start)) via.push(campus);
  if (!airport(start) && airport(end)) via.push(east);
  if (!cape(start) && cape(end)) via.push(west);

  // Leave a small margin around shorelines and corners even between samples.
  const safe: Clearance = (x, z) =>
    clear(x, z) &&
    clear(x + 0.07, z) &&
    clear(x - 0.07, z) &&
    clear(x, z + 0.07) &&
    clear(x, z - 0.07);
  let from = start;
  const points: Point[] = [];
  for (const point of [...via, end]) {
    const part = pathTo(from, point, safe) ?? pathTo(from, point, clear);
    if (!part) return null;
    points.push(...part);
    from = point;
  }
  return points;
}
