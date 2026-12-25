import { describe, expect, it } from 'vitest';
import { gridBounds, tileToWorld } from './grid.ts';

const even = { columns: 4, rows: 2, tileSize: 2 };
const odd = { columns: 3, rows: 3, tileSize: 1 };

describe('tileToWorld', () => {
	it('puts the middle tile of an odd grid at the origin', () => {
		expect(tileToWorld(odd, { column: 1, row: 1 })).toEqual({ x: 0, z: 0 });
	});

	it('returns the centre of the first tile', () => {
		expect(tileToWorld(even, { column: 0, row: 0 })).toEqual({ x: -3, z: -1 });
	});

	it('returns the centre of the last tile', () => {
		expect(tileToWorld(even, { column: 3, row: 1 })).toEqual({ x: 3, z: 1 });
	});
});

describe('gridBounds', () => {
	it('returns the outer edges of the grid around the origin', () => {
		expect(gridBounds(even)).toEqual({ minX: -4, maxX: 4, minZ: -2, maxZ: 2 });
	});
});
