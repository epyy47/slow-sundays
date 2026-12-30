import type { Tile } from '#lib/core/grid.ts';
import type { GridDefinition } from './island.ts';

export type Activity = 'eat' | 'nap' | 'climb' | 'hide' | 'tunnel' | 'chase';

export interface FurnitureDefinition {
	id: string;
	activity: Activity;
	kind: string;
	bond: number;
	happiness: number;
	cooldownMs: number;
}

export interface TileArea {
	from: Tile;
	to: Tile;
}

const MINUTE = 60_000;

export const room: GridDefinition = {
	columns: 16,
	rows: 16,
	tileSize: 0.5
};

// --- Furniture the cat can use ---
export const furniture: FurnitureDefinition[] = [
	{
		id: 'bowl',
		activity: 'eat',
		kind: 'room-meal',
		bond: 3,
		happiness: 30,
		cooldownMs: 10 * MINUTE
	},
	{ id: 'sofa', activity: 'nap', kind: 'nap', bond: 1, happiness: 10, cooldownMs: 5 * MINUTE },
	{ id: 'tower', activity: 'climb', kind: 'climb', bond: 2, happiness: 15, cooldownMs: 5 * MINUTE },
	{ id: 'box', activity: 'hide', kind: 'hide', bond: 2, happiness: 15, cooldownMs: 5 * MINUTE },
	{
		id: 'tunnel',
		activity: 'tunnel',
		kind: 'tunnel',
		bond: 2,
		happiness: 15,
		cooldownMs: 5 * MINUTE
	},
	{ id: 'yarn', activity: 'chase', kind: 'chase', bond: 3, happiness: 20, cooldownMs: 3 * MINUTE }
];

// --- Tiles the cat walks around ---
export const blockedAreas: TileArea[] = [
	{ from: { column: 3, row: 0 }, to: { column: 10, row: 2 } },
	{ from: { column: 11, row: 0 }, to: { column: 15, row: 4 } },
	{ from: { column: 0, row: 0 }, to: { column: 2, row: 2 } },
	{ from: { column: 0, row: 3 }, to: { column: 0, row: 6 } },
	{ from: { column: 0, row: 8 }, to: { column: 2, row: 13 } },
	{ from: { column: 12, row: 8 }, to: { column: 15, row: 11 } },
	{ from: { column: 4, row: 14 }, to: { column: 7, row: 15 } }
];
