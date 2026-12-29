import { tokens } from '#lib/assets/tokens.ts';

export const SHAPES = ['puff', 'leaf', 'spark', 'heart', 'dash'] as const;
export type Shape = (typeof SHAPES)[number];

export const FEEDBACK_IDS = ['plant', 'harvest', 'sell', 'feed', 'toy', 'stroke', 'ripe'] as const;
export const AMBIENT_IDS = ['petal', 'glint'] as const;
export const EFFECT_IDS = [...FEEDBACK_IDS, ...AMBIENT_IDS] as const;
export type EffectId = (typeof EFFECT_IDS)[number];

export type Range = readonly [number, number];

export interface EffectRecipe {
	count: number;
	shape: Shape;
	colours: readonly string[];
	radius: number;
	speed: Range;
	lift: Range;
	drift: readonly [number, number, number];
	gravity: number;
	drag: number;
	life: Range;
	size: readonly [number, number, number];
	fade: Range;
	roll: number;
	spin: number;
	wobble: number;
}

export const POOL_CAPACITY = 128;

// --- Harvest tints ---
export const cropTints: Record<string, string> = {
	radish: tokens.cropRadish,
	carrot: tokens.cropCarrot,
	pumpkin: tokens.cropPumpkin
};

const STILL = [0, 0, 0] as const;

export const recipes: Record<EffectId, EffectRecipe> = {
	// --- Feedback ---
	plant: {
		count: 7,
		shape: 'puff',
		colours: [tokens.soil, tokens.sand],
		radius: 0.25,
		speed: [0.6, 1.3],
		lift: [0.7, 1.4],
		drift: STILL,
		gravity: 3,
		drag: 2.5,
		life: [0.45, 0.7],
		size: [0.1, 0.26, 0.05],
		fade: [0, 0.6],
		roll: 0,
		spin: 0,
		wobble: 0
	},
	harvest: {
		count: 10,
		shape: 'leaf',
		colours: [tokens.grassDark, tokens.grassLight],
		radius: 0.15,
		speed: [0.7, 1.5],
		lift: [1.6, 2.6],
		drift: STILL,
		gravity: 6.5,
		drag: 0.8,
		life: [0.55, 0.85],
		size: [0.12, 0.3, 0.1],
		fade: [0, 0.7],
		roll: Math.PI,
		spin: 8,
		wobble: 0
	},
	sell: {
		count: 10,
		shape: 'spark',
		colours: [tokens.coin, tokens.page],
		radius: 0.35,
		speed: [0.3, 0.9],
		lift: [0.9, 1.8],
		drift: STILL,
		gravity: 1.2,
		drag: 1.5,
		life: [0.6, 1],
		size: [0, 0.34, 0],
		fade: [0, 0.75],
		roll: Math.PI,
		spin: 3,
		wobble: 0
	},
	feed: {
		count: 6,
		shape: 'puff',
		colours: [tokens.catCream, tokens.sand],
		radius: 0.2,
		speed: [0.4, 0.9],
		lift: [0.7, 1.3],
		drift: STILL,
		gravity: 2.5,
		drag: 2,
		life: [0.4, 0.6],
		size: [0.08, 0.22, 0.04],
		fade: [0, 0.6],
		roll: 0,
		spin: 0,
		wobble: 0
	},
	toy: {
		count: 7,
		shape: 'spark',
		colours: [tokens.heart, tokens.coin, tokens.water],
		radius: 0.2,
		speed: [0.6, 1.2],
		lift: [1, 1.8],
		drift: STILL,
		gravity: 4,
		drag: 1,
		life: [0.5, 0.75],
		size: [0, 0.3, 0],
		fade: [0, 0.7],
		roll: Math.PI,
		spin: 5,
		wobble: 0
	},
	stroke: {
		count: 3,
		shape: 'heart',
		colours: [tokens.heart],
		radius: 0.22,
		speed: [0, 0.2],
		lift: [0.45, 0.75],
		drift: STILL,
		gravity: 0,
		drag: 0.6,
		life: [0.9, 1.2],
		size: [0.06, 0.3, 0.16],
		fade: [0, 0.6],
		roll: 0.3,
		spin: 0,
		wobble: 0.12
	},
	ripe: {
		count: 6,
		shape: 'spark',
		colours: [tokens.coin, tokens.page],
		radius: 0.3,
		speed: [0, 0.3],
		lift: [0.5, 1],
		drift: STILL,
		gravity: 0,
		drag: 1.2,
		life: [0.7, 1.1],
		size: [0, 0.3, 0],
		fade: [0, 0.7],
		roll: Math.PI,
		spin: 2,
		wobble: 0
	},

	// --- Ambient ---
	petal: {
		count: 1,
		shape: 'leaf',
		colours: [tokens.heart, tokens.page, tokens.catCream],
		radius: 0,
		speed: [0, 0],
		lift: [-0.34, -0.24],
		drift: [0.5, 0, 0.2],
		gravity: 0,
		drag: 0,
		life: [6, 8],
		size: [0, 0.22, 0.22],
		fade: [0.1, 0.85],
		roll: Math.PI,
		spin: 2.5,
		wobble: 0.35
	},
	glint: {
		count: 1,
		shape: 'dash',
		colours: [tokens.page],
		radius: 0,
		speed: [0, 0],
		lift: [0, 0],
		drift: STILL,
		gravity: 0,
		drag: 0,
		life: [1.2, 2],
		size: [0.1, 0.6, 0.1],
		fade: [0.3, 0.6],
		roll: 0,
		spin: 0,
		wobble: 0
	}
};
