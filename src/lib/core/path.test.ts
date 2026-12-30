import { describe, expect, it } from 'vitest';
import { obstacles, room } from '#lib/content/room.ts';
import {
	findPath,
	freeTiles,
	isClear,
	nearestFree,
	straighten,
	tileAt,
	worldToTile
} from './path.ts';

const grid = { columns: 5, rows: 3, tileSize: 1 };
// Covers the first two rows of the middle column.
const wall = [{ minX: -0.4, maxX: 0.4, minZ: -1.5, maxZ: 0.4 }];
const RADIUS = 0.3;

describe('findPath', () => {
	it('walks around furniture without cutting its corners', () => {
		const free = freeTiles(grid, RADIUS, wall);
		const path = findPath(grid, free, { column: 1, row: 0 }, { column: 3, row: 0 });
		expect(path).toEqual([
			{ column: 1, row: 1 },
			{ column: 1, row: 2 },
			{ column: 2, row: 2 },
			{ column: 3, row: 2 },
			{ column: 3, row: 1 },
			{ column: 3, row: 0 }
		]);
	});

	it('returns null when the way is shut', () => {
		const free = freeTiles(grid, RADIUS, [{ ...wall[0], maxZ: 1.5 }]);
		expect(findPath(grid, free, { column: 0, row: 0 }, { column: 4, row: 0 })).toBeNull();
	});
});

describe('nearestFree', () => {
	it('moves a blocked tile to the closest open one', () => {
		const free = freeTiles(grid, RADIUS, wall);
		expect(nearestFree(grid, free, { column: 2, row: 1 })).toEqual({ column: 1, row: 1 });
	});
});

describe('straighten', () => {
	const bounds = { minX: -5, maxX: 5, minZ: -5, maxZ: 5 };
	const crate = [{ minX: 1, maxX: 2, minZ: -1, maxZ: 1 }];
	const clear = (point: { x: number; z: number }) => isClear(point, 0.4, bounds, crate);

	it('goes straight over open floor', () => {
		const points = [0, 1, 2, 3].map((z) => ({ x: 0, z }));
		expect(straighten(points, clear)).toEqual([points[0], points[3]]);
	});

	it('keeps the corner that leads around furniture', () => {
		const points = [
			{ x: 0, z: 0 },
			{ x: 0.5, z: 1.5 },
			{ x: 2.5, z: 1.5 },
			{ x: 3, z: 0 }
		];
		expect(straighten(points, clear)).toEqual(points);
	});
});

describe('living room', () => {
	it('lets the cat reach every open tile', () => {
		const free = freeTiles(room, 0.42, obstacles);
		const start = worldToTile(room, { x: 0, z: 0 });
		const cutOff = free.flatMap((open, index) => {
			const tile = tileAt(room, index);
			const home = tile.column === start.column && tile.row === start.row;
			return open && !home && findPath(room, free, start, tile) === null ? [tile] : [];
		});
		expect(cutOff).toEqual([]);
	});
});
