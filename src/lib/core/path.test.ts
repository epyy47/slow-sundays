import { describe, expect, it } from 'vitest';
import { blockedAreas, room } from '#lib/content/room.ts';
import { findPath, freeTiles, nearestFree, worldToTile } from './path.ts';

const grid = { columns: 5, rows: 3, tileSize: 1 };
const wall = [{ from: { column: 2, row: 0 }, to: { column: 2, row: 1 } }];

describe('findPath', () => {
	it('walks around furniture without cutting its corners', () => {
		const free = freeTiles(grid, wall);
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
		const free = freeTiles(grid, [{ from: { column: 2, row: 0 }, to: { column: 2, row: 2 } }]);
		expect(findPath(grid, free, { column: 0, row: 0 }, { column: 4, row: 0 })).toBeNull();
	});
});

describe('nearestFree', () => {
	it('moves a blocked tile to the closest open one', () => {
		const free = freeTiles(grid, wall);
		expect(nearestFree(grid, free, { column: 2, row: 1 })).toEqual({ column: 1, row: 1 });
	});
});

describe('living room', () => {
	it('lets the cat reach every open tile', () => {
		const free = freeTiles(room, blockedAreas);
		const start = worldToTile(room, { x: 0, z: 0 });
		const cutOff = free.flatMap((open, index) => {
			const tile = { column: index % room.columns, row: Math.floor(index / room.columns) };
			const home = tile.column === start.column && tile.row === start.row;
			return open && !home && findPath(room, free, start, tile) === null ? [tile] : [];
		});
		expect(cutOff).toEqual([]);
	});
});
