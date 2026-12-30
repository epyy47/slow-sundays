import type { GridDefinition } from '#lib/content/island.ts';
import type { TileArea } from '#lib/content/room.ts';
import type { GroundPoint, Tile } from './grid.ts';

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

export function freeTiles(grid: GridDefinition, areas: readonly TileArea[]): boolean[] {
	const free = new Array<boolean>(grid.columns * grid.rows).fill(true);
	for (const { from, to } of areas) {
		for (let row = from.row; row <= to.row; row++) {
			for (let column = from.column; column <= to.column; column++) {
				free[row * grid.columns + column] = false;
			}
		}
	}
	return free;
}

export function nearestFree(grid: GridDefinition, free: readonly boolean[], tile: Tile): Tile {
	let best = tile;
	let bestDistance = Infinity;
	for (let index = 0; index < free.length; index++) {
		if (!free[index]) continue;
		const candidate = { column: index % grid.columns, row: Math.floor(index / grid.columns) };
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
