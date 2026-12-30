import type { GridDefinition } from '#lib/content/island.ts';
import { gridBounds, tileToWorld, type GroundBounds, type GroundPoint, type Tile } from './grid.ts';

const SIGHT_STEP = 0.08;

const STEPS = [
	[1, 0],
	[-1, 0],
	[0, 1],
	[0, -1],
	[1, 1],
	[1, -1],
	[-1, 1],
	[-1, -1]
] as const;

export function worldToTile(grid: GridDefinition, point: GroundPoint): Tile {
	const clamp = (value: number, count: number) => Math.min(count - 1, Math.max(0, value));
	return {
		column: clamp(Math.floor(point.x / grid.tileSize + grid.columns / 2), grid.columns),
		row: clamp(Math.floor(point.z / grid.tileSize + grid.rows / 2), grid.rows)
	};
}

// True when a circle at the point touches no furniture and stays inside the room.
export function isClear(
	point: GroundPoint,
	radius: number,
	room: GroundBounds,
	obstacles: readonly GroundBounds[]
): boolean {
	const { x, z } = point;
	if (x - radius < room.minX || x + radius > room.maxX) return false;
	if (z - radius < room.minZ || z + radius > room.maxZ) return false;
	return obstacles.every((area) => {
		const awayX = Math.max(area.minX - x, 0, x - area.maxX);
		const awayZ = Math.max(area.minZ - z, 0, z - area.maxZ);
		return Math.hypot(awayX, awayZ) >= radius;
	});
}

export function freeTiles(
	grid: GridDefinition,
	radius: number,
	obstacles: readonly GroundBounds[]
): boolean[] {
	const bounds = gridBounds(grid);
	return Array.from({ length: grid.columns * grid.rows }, (_, index) =>
		isClear(tileToWorld(grid, tileAt(grid, index)), radius, bounds, obstacles)
	);
}

export function tileAt(grid: GridDefinition, index: number): Tile {
	return { column: index % grid.columns, row: Math.floor(index / grid.columns) };
}

// Drops every point that the walker can skip by going straight on.
export function straighten(
	points: readonly GroundPoint[],
	clear: (point: GroundPoint) => boolean
): GroundPoint[] {
	const open = (from: GroundPoint, to: GroundPoint) => {
		const steps = Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / SIGHT_STEP);
		for (let step = 1; step < steps; step++) {
			const t = step / steps;
			if (!clear({ x: from.x + (to.x - from.x) * t, z: from.z + (to.z - from.z) * t }))
				return false;
		}
		return true;
	};
	const kept = points.slice(0, 1);
	let at = 0;
	while (at < points.length - 1) {
		let next = points.length - 1;
		while (next > at + 1 && !open(points[at], points[next])) next--;
		kept.push(points[next]);
		at = next;
	}
	return kept;
}

export function nearestFree(grid: GridDefinition, free: readonly boolean[], tile: Tile): Tile {
	let best = tile;
	let bestDistance = Infinity;
	for (let index = 0; index < free.length; index++) {
		if (!free[index]) continue;
		const candidate = tileAt(grid, index);
		const distance = Math.hypot(candidate.column - tile.column, candidate.row - tile.row);
		if (distance >= bestDistance) continue;
		best = candidate;
		bestDistance = distance;
	}
	return best;
}

// Shortest walk between two tiles, without cutting furniture corners. Null when there is none.
export function findPath(
	grid: GridDefinition,
	free: readonly boolean[],
	from: Tile,
	to: Tile
): Tile[] | null {
	const { columns, rows } = grid;
	const open = (column: number, row: number) =>
		column >= 0 && column < columns && row >= 0 && row < rows && free[row * columns + column];
	const start = from.row * columns + from.column;
	const goal = to.row * columns + to.column;
	if (!free[goal]) return null;

	const cost = new Array<number>(columns * rows).fill(Infinity);
	const previous = new Array<number>(columns * rows).fill(-1);
	const waiting = new Set([start]);
	cost[start] = 0;
	while (waiting.size > 0) {
		let index = -1;
		for (const candidate of waiting)
			if (index < 0 || cost[candidate] < cost[index]) index = candidate;
		if (index === goal) break;
		waiting.delete(index);
		const column = index % columns;
		const row = Math.floor(index / columns);
		for (const [dx, dy] of STEPS) {
			if (!open(column + dx, row + dy)) continue;
			if (dx !== 0 && dy !== 0 && !(open(column + dx, row) && open(column, row + dy))) continue;
			const next = (row + dy) * columns + column + dx;
			const total = cost[index] + Math.hypot(dx, dy);
			if (total >= cost[next]) continue;
			cost[next] = total;
			previous[next] = index;
			waiting.add(next);
		}
	}
	if (cost[goal] === Infinity) return null;

	const path: Tile[] = [];
	for (let index = goal; index !== start; index = previous[index]) {
		path.unshift({ column: index % columns, row: Math.floor(index / columns) });
	}
	return path;
}
