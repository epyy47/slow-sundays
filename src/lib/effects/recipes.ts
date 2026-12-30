import { tokens } from '#lib/assets/tokens.ts';

export const SHAPES = ['puff', 'leaf', 'spark', 'heart', 'dash'] as const;
export type Shape = (typeof SHAPES)[number];

export const EFFECT_IDS = ['feed', 'toy', 'stroke'] as const;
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

const STILL = [0, 0, 0] as const;

export const recipes: Record<EffectId, EffectRecipe> = {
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
		colours: [tokens.heart, tokens.spark, tokens.water],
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
	}
};
