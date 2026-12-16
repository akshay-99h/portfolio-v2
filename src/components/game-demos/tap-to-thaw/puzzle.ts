export type ArrowDirection = "xp" | "xn" | "yp" | "yn" | "zp" | "zn";

type BlockSeed = {
  id: string;
  x: number;
  y: number;
  z: number;
  direction: ArrowDirection;
};

const DIRECTIONS: ArrowDirection[] = ["xp", "xn", "yp", "yn", "zp", "zn"];

function mulberry32(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let mixed = Math.imul(value ^ (value >>> 15), value | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

function createShellCells(): Array<[number, number, number]> {
  const cells: Array<[number, number, number]> = [];
  for (let x = -1; x <= 1; x += 1) {
    for (let y = -1; y <= 1; y += 1) {
      for (let z = -1; z <= 1; z += 1) {
        if (Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) === 1) {
          cells.push([x, y, z]);
        }
      }
    }
  }
  return cells;
}

function shuffleInPlace<T>(items: T[], random: () => number): T[] {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    const temp = items[index];
    items[index] = items[swapIndex] as T;
    items[swapIndex] = temp as T;
  }
  return items;
}

function canClearPuzzle(blocks: BlockSeed[]) {
  const board: BoardBlock[] = blocks.map((block) => ({
    ...block,
    state: "active",
  }));
  for (const _ of board) {
    const next = board.find(
      (block) => block.state === "active" && !isBlocked(block, board),
    );
    if (!next) return false;
    next.state = "removed";
  }
  return true;
}

function pickSafeDirection(
  cell: Omit<BlockSeed, "direction" | "id">,
  assigned: BlockSeed[],
  random: () => number,
): ArrowDirection {
  const start = Math.floor(random() * DIRECTIONS.length);
  const ordered = Array.from({ length: DIRECTIONS.length }, (_, offset) => {
    const index = (start + offset) % DIRECTIONS.length;
    return DIRECTIONS[index] ?? "xp";
  });

  for (const direction of ordered) {
    const candidate: BlockSeed = {
      id: "candidate",
      x: cell.x,
      y: cell.y,
      z: cell.z,
      direction,
    };

    // Removing blocks only clears paths. Test the whole board so longer
    // cycles cannot slip past a pairwise check.
    if (canClearPuzzle([...assigned, candidate])) return direction;
  }

  // Every shell cell has at least one outward exit, so a valid candidate
  // always exists when the previously assigned blocks are solvable.
  throw new Error("The arrow-block shell has no valid direction.");
}

export function createPuzzle(seed: number): BlockSeed[] {
  const random = mulberry32(seed);
  const cells = shuffleInPlace([...createShellCells()], random);
  const blockCount = 18 + Math.floor(random() * 4);
  const selected = cells.slice(0, blockCount);

  const assigned: BlockSeed[] = [];

  for (let index = 0; index < selected.length; index += 1) {
    const [x, y, z] = selected[index] ?? [0, 0, 0];
    const direction = pickSafeDirection({ x, y, z }, assigned, random);
    assigned.push({
      id: `B-${index + 1}`,
      x,
      y,
      z,
      direction,
    });
  }

  return assigned;
}

export type BoardBlock = BlockSeed & {
  state: "active" | "removing" | "removed";
};

export function isBlocked(block: BoardBlock, blocks: BoardBlock[]): boolean {
  const blockers = blocks.filter((candidate) => candidate.state === "active");
  if (block.direction === "xp") {
    return blockers.some(
      (candidate) =>
        candidate.id !== block.id &&
        candidate.x > block.x &&
        candidate.y === block.y &&
        candidate.z === block.z,
    );
  }

  if (block.direction === "xn") {
    return blockers.some(
      (candidate) =>
        candidate.id !== block.id &&
        candidate.x < block.x &&
        candidate.y === block.y &&
        candidate.z === block.z,
    );
  }

  if (block.direction === "yp") {
    return blockers.some(
      (candidate) =>
        candidate.id !== block.id &&
        candidate.y > block.y &&
        candidate.x === block.x &&
        candidate.z === block.z,
    );
  }

  if (block.direction === "yn") {
    return blockers.some(
      (candidate) =>
        candidate.id !== block.id &&
        candidate.y < block.y &&
        candidate.x === block.x &&
        candidate.z === block.z,
    );
  }

  if (block.direction === "zp") {
    return blockers.some(
      (candidate) =>
        candidate.id !== block.id &&
        candidate.z > block.z &&
        candidate.x === block.x &&
        candidate.y === block.y,
    );
  }

  return blockers.some(
    (candidate) =>
      candidate.id !== block.id &&
      candidate.z < block.z &&
      candidate.x === block.x &&
      candidate.y === block.y,
  );
}
