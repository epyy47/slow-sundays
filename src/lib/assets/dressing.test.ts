import { describe, expect, it } from 'vitest';
import { buildings, dressing, pathStones } from '#lib/content/dressing.ts';
import { island } from '#lib/content/island.ts';
import { pets } from '#lib/content/pets.ts';
import { plots } from '#lib/content/plots.ts';
import { shop } from '#lib/content/shop.ts';
import { stall } from '#lib/content/stall.ts';
import { models } from './manifest.ts';

const ROAM_TILES = 2;
const SHORE_MARGIN = 1.5;
const WATER_MARGIN = 3.5;

const ids = new Set(Object.keys(models));

function key(column: number, row: number): string {
	return `${column},${row}`;
}

const reserved = new Set(
	[...plots.map((plot) => plot.tile), stall.tile, shop.tile].map((tile) =>
		key(tile.column, tile.row)
	)
);

const roam = new Set<string>();
for (const pet of pets) {
	for (let column = -ROAM_TILES; column <= ROAM_TILES; column++) {
		for (let row = -ROAM_TILES; row <= ROAM_TILES; row++) {
			roam.add(key(pet.homeTile.column + column, pet.homeTile.row + row));
		}
	}
}

function label(placement: { model: string; column: number; row: number }): string {
	return `${placement.model} at ${placement.column},${placement.row}`;
}

describe('island dressing', () => {
	it('has placements', () => {
		expect(dressing.length).toBeGreaterThan(0);
	});

	it('uses model ids from the manifest', () => {
		for (const placement of [...dressing, ...buildings]) {
			expect(ids.has(placement.model), label(placement)).toBe(true);
		}
	});

	it('keeps plot, stall and shop tiles free', () => {
		for (const placement of dressing) {
			const tile = key(Math.round(placement.column), Math.round(placement.row));
			expect(reserved.has(tile), label(placement)).toBe(false);
		}
	});

	it('keeps the tiles the cat can roam free', () => {
		for (const placement of dressing) {
			const tile = key(Math.round(placement.column), Math.round(placement.row));
			expect(roam.has(tile), label(placement)).toBe(false);
		}
	});

	it('stays within the island and its shore', () => {
		for (const placement of dressing) {
			const margin = placement.model.startsWith('waterlily') ? WATER_MARGIN : SHORE_MARGIN;
			expect(placement.column, label(placement)).toBeGreaterThanOrEqual(-0.5 - margin);
			expect(placement.column, label(placement)).toBeLessThanOrEqual(island.columns - 0.5 + margin);
			expect(placement.row, label(placement)).toBeGreaterThanOrEqual(-0.5 - margin);
			expect(placement.row, label(placement)).toBeLessThanOrEqual(island.rows - 0.5 + margin);
		}
	});

	it('puts the stall and the shop on their tiles', () => {
		const tiles = buildings.map((building) =>
			key(Math.round(building.column), Math.round(building.row))
		);
		expect(tiles).toContain(key(stall.tile.column, stall.tile.row));
		expect(tiles).toContain(key(shop.tile.column, shop.tile.row));
	});

	it('keeps the path stones off plot, stall and shop tiles', () => {
		for (const stone of pathStones) {
			const tile = key(Math.round(stone.column), Math.round(stone.row));
			expect(reserved.has(tile), `stone at ${stone.column},${stone.row}`).toBe(false);
		}
	});
});
