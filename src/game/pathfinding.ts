import { FURNITURE_MAP } from './data';
import type { PlacedFurniture } from './types';

export interface TileCoord {
  tx: number;
  ty: number;
}

const DIRS: TileCoord[] = [
  { tx: 1, ty: 0 },
  { tx: -1, ty: 0 },
  { tx: 0, ty: 1 },
  { tx: 0, ty: -1 },
];

export function getEntranceTile(gridSize: number): TileCoord {
  return { tx: Math.floor(gridSize / 2), ty: gridSize - 1 };
}

export function getSidewalkEntranceTile(gridSize: number): TileCoord {
  return { tx: Math.floor(gridSize / 2), ty: gridSize };
}

export function buildBlockedSet(furniture: PlacedFurniture[]): Set<string> {
  const blocked = new Set<string>();
  for (const item of furniture) {
    const def = FURNITURE_MAP[item.defId];
    if (def && !def.walkable) {
      blocked.add(`${item.tx},${item.ty}`);
    }
  }
  return blocked;
}

export function isTileWalkable(
  tx: number,
  ty: number,
  gridSize: number,
  blocked: Set<string>,
  allowTarget?: TileCoord,
  allowKakiLima = false
): boolean {
  const maxY = allowKakiLima ? gridSize + 1 : gridSize;
  if (tx < 0 || ty < 0 || tx >= gridSize || ty >= maxY) return false;
  if (allowTarget && tx === allowTarget.tx && ty === allowTarget.ty) return true;
  return !blocked.has(`${tx},${ty}`);
}

export function findPath(
  start: TileCoord,
  goal: TileCoord,
  gridSize: number,
  blocked: Set<string>,
  adjacentToGoal = false,
  allowKakiLima = false
): TileCoord[] {
  const maxY = allowKakiLima ? gridSize + 1 : gridSize;
  const clampX = (v: number) => Math.max(0, Math.min(gridSize - 1, v));
  const clampY = (v: number) => Math.max(0, Math.min(maxY - 1, v));
  const sx = clampX(Math.round(start.tx));
  const sy = clampY(Math.round(start.ty));
  const gx = clampX(Math.round(goal.tx));
  const gy = clampY(Math.round(goal.ty));

  const targetTiles: TileCoord[] = [];
  if (adjacentToGoal) {
    for (const d of DIRS) {
      const nx = gx + d.tx;
      const ny = gy + d.ty;
      if (isTileWalkable(nx, ny, gridSize, blocked, undefined, allowKakiLima)) {
        targetTiles.push({ tx: nx, ty: ny });
      }
    }
    if (targetTiles.length === 0) return [];
  } else {
    targetTiles.push({ tx: gx, ty: gy });
  }

  const targetKeys = new Set(targetTiles.map((t) => `${t.tx},${t.ty}`));
  const startKey = `${sx},${sy}`;
  if (targetKeys.has(startKey)) return [];

  const open: Array<{ tx: number; ty: number; g: number; f: number }> = [];
  const cameFrom = new Map<string, string>();
  const gScore = new Map<string, number>();

  const heuristic = (x: number, y: number) => {
    let best = Infinity;
    for (const t of targetTiles) {
      const d = Math.abs(x - t.tx) + Math.abs(y - t.ty);
      if (d < best) best = d;
    }
    return best;
  };

  gScore.set(startKey, 0);
  open.push({ tx: sx, ty: sy, g: 0, f: heuristic(sx, sy) });
  const closed = new Set<string>();

  while (open.length > 0) {
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[bestIdx].f) bestIdx = i;
    }
    const current = open.splice(bestIdx, 1)[0];
    const cKey = `${current.tx},${current.ty}`;

    if (targetKeys.has(cKey)) {
      const path: TileCoord[] = [];
      let trace: string | undefined = cKey;
      while (trace && trace !== startKey) {
        const [px, py] = trace.split(',').map(Number);
        path.push({ tx: px, ty: py });
        trace = cameFrom.get(trace);
      }
      path.reverse();
      return path;
    }

    closed.add(cKey);

    for (const d of DIRS) {
      const nx = current.tx + d.tx;
      const ny = current.ty + d.ty;
      const nKey = `${nx},${ny}`;
      if (closed.has(nKey)) continue;
      const allowTarget = !adjacentToGoal ? { tx: gx, ty: gy } : undefined;
      if (!isTileWalkable(nx, ny, gridSize, blocked, allowTarget, allowKakiLima)) continue;

      const tentativeG = current.g + 1;
      const prevG = gScore.get(nKey);
      if (prevG === undefined || tentativeG < prevG) {
        cameFrom.set(nKey, cKey);
        gScore.set(nKey, tentativeG);
        open.push({ tx: nx, ty: ny, g: tentativeG, f: tentativeG + heuristic(nx, ny) });
      }
    }
  }

  return [];
}

export function getAdjacentTable(
  chair: PlacedFurniture,
  furniture: PlacedFurniture[]
): PlacedFurniture | null {
  for (const item of furniture) {
    if (isTable(item.defId)) {
      const dist = Math.abs(item.tx - chair.tx) + Math.abs(item.ty - chair.ty);
      if (dist === 1) return item;
    }
  }
  return null;
}

export function isChair(defId: string): boolean {
  return defId === 'plastic_chair' || defId === 'kopitiam_chair' || defId === 'rattan_chair';
}

export function isTable(defId: string): boolean {
  return defId === 'plastic_table' || defId === 'marble_table' || defId === 'vip_table';
}

export function isStove(defId: string): boolean {
  return (
    defId === 'wok_stove' ||
    defId === 'roti_griddle' ||
    defId === 'teh_station' ||
    defId === 'satay_grill' ||
    defId === 'tandoori_oven'
  );
}

export function isAllowedOnKakiLima(defId: string): boolean {
  return (
    isTable(defId) ||
    isChair(defId) ||
    defId === 'stand_fan' ||
    defId === 'bougainvillea' ||
    defId === 'neon_sign' ||
    defId === 'staff_bench' ||
    defId === 'air_balang' ||
    defId === 'congkak_corner' ||
    defId === 'radio_mamak'
  );
}
