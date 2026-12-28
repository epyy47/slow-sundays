import { shop } from './shop.ts';
import { stall } from './stall.ts';

export interface DressingPlacement {
	model: string;
	column: number;
	row: number;
	y?: number;
	turn?: number;
	scale: number;
}

export interface PathStone {
	column: number;
	row: number;
	turn: number;
	scale: number;
}

const QUARTER_TURN = Math.PI / 2;

// --- Scales ---
const BUILDING = 1.7;
const TREE = 1.7;
const ROCK = 1.8;
const FENCE = 1.25;
const PROP = 1.5;
const PLANT = 1.3;
const GRASS = 0.9;
const BUSH = 0.5;
const LILY = 2.6;

// --- Levels ---
const SAND_Y = -0.85;
const WATER_Y = -1.09;

// --- Stall and shop ---
export const stallBuilding: DressingPlacement = {
	model: 'stall',
	column: stall.tile.column,
	row: stall.tile.row - 0.2,
	scale: 1.25
};

export const shopBuilding: DressingPlacement = {
	model: 'shop',
	column: shop.tile.column,
	row: shop.tile.row,
	scale: 1.4
};

export const buildings: DressingPlacement[] = [stallBuilding, shopBuilding];

// --- Homestead ---
const homestead: DressingPlacement[] = [
	{ model: 'house', column: 2.3, row: 1.5, scale: BUILDING },
	{ model: 'well', column: 6.6, row: 1.2, turn: -QUARTER_TURN, scale: BUILDING },
	{ model: 'bucket', column: 7.6, row: 1.7, scale: PROP }
];

// --- Trees ---
const trees: DressingPlacement[] = [
	{ model: 'tree-b', column: 0.4, row: 0.3, scale: TREE },
	{ model: 'tree-a', column: 0.3, row: 3.6, scale: TREE },
	{ model: 'tree-b', column: 0.4, row: 6.6, scale: TREE * 0.9 },
	{ model: 'tree-a', column: 0.2, row: 10.4, turn: 1, scale: TREE },
	{ model: 'trees-small', column: 10.3, row: 0.7, scale: TREE * 0.9 },
	{ model: 'tree-a', column: 4.2, row: 0.2, turn: 2, scale: TREE * 0.85 }
];

// --- Fence ---
const FENCE_ROW = 11.2;
const fence: DressingPlacement[] = [
	{ model: 'fence', column: 1.56, row: FENCE_ROW, turn: QUARTER_TURN, scale: FENCE },
	{ model: 'fence-gate', column: 3, row: FENCE_ROW, turn: QUARTER_TURN, scale: FENCE },
	{ model: 'fence', column: 4.44, row: FENCE_ROW, turn: QUARTER_TURN, scale: FENCE },
	{ model: 'fence', column: 5.88, row: FENCE_ROW, turn: QUARTER_TURN, scale: FENCE }
];

// --- Rocks ---
const rocks: DressingPlacement[] = [
	{ model: 'rock-c', column: 0.6, row: 2, scale: ROCK },
	{ model: 'rock-e', column: 8.7, row: 0.5, turn: 0.6, scale: ROCK },
	{ model: 'rock-b', column: 10.6, row: 4.4, scale: ROCK },
	{ model: 'rock-c', column: 10.5, row: 8.8, turn: 2.2, scale: ROCK },
	{ model: 'rock-e', column: 9.7, row: 10.7, turn: -0.5, scale: ROCK },
	{ model: 'rock-d', column: 1.3, row: 8.7, turn: 1.2, scale: ROCK },
	{ model: 'rock-a', column: 2.2, row: 4.2, scale: ROCK },
	{ model: 'rock-d', column: 12.3, row: 6.2, y: SAND_Y, turn: 0.8, scale: ROCK },
	{ model: 'rock-b', column: 7.4, row: 12.4, y: SAND_Y, turn: 2, scale: ROCK }
];

// --- Plants ---
const plants: DressingPlacement[] = [
	{ model: 'grass-3', column: 1.5, row: 5.4, scale: GRASS },
	{ model: 'grass-2', column: 0.9, row: 5.9, turn: 1, scale: GRASS },
	{ model: 'grass-2', column: 2.2, row: 9.9, turn: 2, scale: GRASS },
	{ model: 'grass-3', column: 10.6, row: 6.4, turn: 0.5, scale: GRASS },
	{ model: 'grass-2', column: 9.6, row: 2.4, turn: 1.5, scale: GRASS },
	{ model: 'grass-1', column: 5.4, row: 0.6, turn: 2.5, scale: GRASS },
	{ model: 'grass-2', column: 10.7, row: 10.5, turn: 3, scale: GRASS },
	{ model: 'grass-1', column: 3.4, row: 3.3, scale: GRASS },
	{ model: 'flower-3', column: 1.9, row: 7.4, scale: PLANT },
	{ model: 'flowers-ripe', column: 1.4, row: 7.8, turn: 1, scale: PLANT },
	{ model: 'flower-4', column: 9.6, row: 9.4, turn: 2, scale: PLANT * 0.8 },
	{ model: 'flowers-ripe', column: 10.2, row: 9.9, scale: PLANT },
	{ model: 'flower-3', column: 10.1, row: 2.9, turn: 1.2, scale: PLANT },
	{ model: 'flowers-ripe', column: 3.5, row: 2.4, turn: 0.4, scale: PLANT },
	{ model: 'flower-3', column: 0.9, row: 9.2, turn: 2, scale: PLANT },
	{ model: 'bush-berries-4', column: 10.5, row: 7.5, scale: BUSH },
	{ model: 'bush-berries-3', column: 9, row: 11, turn: 1, scale: BUSH },
	{ model: 'bush-berries-4', column: 0.5, row: 8, turn: 2, scale: BUSH }
];

// --- Props ---
const props: DressingPlacement[] = [
	{ model: 'crate-open', column: 9.75, row: 5.4, turn: -0.3, scale: PROP },
	{ model: 'barrel', column: 9.6, row: 4.6, scale: PROP },
	{ model: 'sack', column: 10.1, row: 4.9, turn: 0.9, scale: PROP * 1.5 },
	{ model: 'wheelbarrow', column: 2.9, row: 5.2, turn: -0.7, scale: PROP * 1.2 },
	{ model: 'bucket', column: 3.3, row: 4.4, scale: PROP }
];

// --- Waterlilies ---
const lilies: DressingPlacement[] = [
	{ model: 'waterlily-b', column: 13.5, row: 8.4, y: WATER_Y, scale: LILY },
	{ model: 'waterlily-a', column: 13.9, row: 9.3, y: WATER_Y, turn: 1, scale: LILY },
	{ model: 'waterlily-b', column: 9.4, row: 13.7, y: WATER_Y, turn: 2, scale: LILY },
	{ model: 'waterlily-a', column: 10.4, row: 13.4, y: WATER_Y, turn: 4, scale: LILY * 0.8 },
	{ model: 'waterlily-a', column: 4.5, row: 13.6, y: WATER_Y, scale: LILY },
	{ model: 'waterlily-a', column: 13.6, row: 3, y: WATER_Y, turn: 0.7, scale: LILY }
];

export const dressing: DressingPlacement[] = [
	...homestead,
	...trees,
	...fence,
	...rocks,
	...plants,
	...props,
	...lilies
];

// --- Path ---
export const pathStones: PathStone[] = [
	{ column: 3.02, row: 10.5, turn: 0.1, scale: 1 },
	{ column: 3.1, row: 9.7, turn: -0.15, scale: 0.9 },
	{ column: 3.05, row: 8.9, turn: 0.2, scale: 1 },
	{ column: 3.2, row: 8.1, turn: -0.1, scale: 0.9 },
	{ column: 3.3, row: 7.3, turn: 0.25, scale: 1 }
];
