import type { GroundBounds } from '#lib/core/grid.ts';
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

export interface Footprint extends GroundBounds {
	id: string;
}

const MINUTE = 60_000;

export const room: GridDefinition = {
	columns: 32,
	rows: 32,
	tileSize: 0.25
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

// --- Floor that furniture covers, in scene units ---
export const obstacles: Footprint[] = [
	{ id: 'sofa', minX: -2.35, maxX: 1.15, minZ: -4, maxZ: -2.5 },
	{ id: 'tower', minX: 1.5, maxX: 4, minZ: -4, maxZ: -1.8 },
	{ id: 'lamp', minX: 1.25, maxX: 1.85, minZ: -4, maxZ: -3.3 },
	{ id: 'plant', minX: -4, maxX: -2.65, minZ: -4, maxZ: -2.65 },
	{ id: 'shelf', minX: -4, maxX: -3.4, minZ: -2.75, maxZ: -1.35 },
	{ id: 'tunnel', minX: -4, maxX: -2.42, minZ: 0.3, maxZ: 2.7 },
	{ id: 'box', minX: 1.95, maxX: 4, minZ: -0.05, maxZ: 2.05 },
	{ id: 'bowl', minX: -1.25, maxX: 0.37, minZ: 3.14, maxZ: 4 }
];
