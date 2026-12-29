import { describe, expect, it } from 'vitest';
import { linearRgb } from './colour.ts';
import { emit, FADE_COUNT, FADE_SECONDS } from './emit.ts';
import { FIELD, ParticlePool } from './pool.ts';
import { SHAPES, type EffectRecipe } from './recipes.ts';

const recipe: EffectRecipe = {
	count: 8,
	shape: 'spark',
	colours: ['#ff0000', '#00ff00'],
	radius: 0.5,
	speed: [1, 2],
	lift: [3, 4],
	drift: [0, 0, 0],
	gravity: 5,
	drag: 0.5,
	life: [1, 2],
	size: [0, 0.2, 0.1],
	fade: [0.1, 0.6],
	roll: 1,
	spin: 2,
	wobble: 0.3
};

function sequence(): () => number {
	let index = 0;
	return () => (index++ * 0.618034) % 1;
}

function slots(pool: ParticlePool): number[] {
	return Array.from({ length: pool.count }, (_, slot) => slot);
}

describe('emit with full motion', () => {
	it('spawns the recipe count and returns it', () => {
		const pool = new ParticlePool(32);
		expect(emit(pool, recipe, 0, 0, 0, 'full', sequence())).toBe(8);
		expect(pool.count).toBe(8);
	});

	it('starts each particle inside the spawn radius at the origin height', () => {
		const pool = new ParticlePool(32);
		emit(pool, recipe, 10, 2, -4, 'full', sequence());
		for (const slot of slots(pool)) {
			const reach = Math.hypot(pool.get(slot, FIELD.X) - 10, pool.get(slot, FIELD.Z) + 4);
			expect(reach).toBeLessThanOrEqual(0.5 + 1e-6);
			expect(pool.get(slot, FIELD.Y)).toBe(2);
		}
	});

	it('keeps the speed, lift and life inside the recipe ranges', () => {
		const pool = new ParticlePool(32);
		emit(pool, recipe, 0, 0, 0, 'full', sequence());
		for (const slot of slots(pool)) {
			const speed = Math.hypot(pool.get(slot, FIELD.VX), pool.get(slot, FIELD.VZ));
			expect(speed).toBeGreaterThanOrEqual(1 - 1e-6);
			expect(speed).toBeLessThanOrEqual(2 + 1e-6);
			expect(pool.get(slot, FIELD.VY)).toBeGreaterThanOrEqual(3);
			expect(pool.get(slot, FIELD.VY)).toBeLessThanOrEqual(4);
			expect(pool.get(slot, FIELD.LIFE)).toBeGreaterThanOrEqual(1);
			expect(pool.get(slot, FIELD.LIFE)).toBeLessThanOrEqual(2);
		}
	});

	it('adds the drift to the velocity', () => {
		const pool = new ParticlePool(4);
		const still = { ...recipe, count: 1, speed: [0, 0], lift: [0, 0], drift: [1, -2, 3] } as const;
		emit(pool, still, 0, 0, 0, 'full', sequence());
		expect(pool.get(0, FIELD.VX)).toBe(1);
		expect(pool.get(0, FIELD.VY)).toBe(-2);
		expect(pool.get(0, FIELD.VZ)).toBe(3);
	});

	it('copies the gravity, drag, fade, wobble and shape from the recipe', () => {
		const pool = new ParticlePool(32);
		emit(pool, recipe, 0, 0, 0, 'full', sequence());
		for (const slot of slots(pool)) {
			expect(pool.get(slot, FIELD.GRAVITY)).toBe(5);
			expect(pool.get(slot, FIELD.DRAG)).toBe(0.5);
			expect(pool.get(slot, FIELD.FADE_IN)).toBeCloseTo(0.1);
			expect(pool.get(slot, FIELD.FADE_OUT)).toBeCloseTo(0.6);
			expect(pool.get(slot, FIELD.WOBBLE)).toBeCloseTo(0.3);
			expect(pool.get(slot, FIELD.SHAPE)).toBe(SHAPES.indexOf('spark'));
		}
	});

	it('scales the three sizes of a particle by the same factor', () => {
		const pool = new ParticlePool(32);
		emit(pool, recipe, 0, 0, 0, 'full', sequence());
		for (const slot of slots(pool)) {
			const peak = pool.get(slot, FIELD.SIZE_PEAK);
			expect(peak).toBeGreaterThan(0.1);
			expect(peak).toBeLessThan(0.3);
			expect(pool.get(slot, FIELD.SIZE_START)).toBe(0);
			expect(pool.get(slot, FIELD.SIZE_END)).toBeCloseTo(peak / 2);
		}
	});

	it('keeps the roll and the spin inside the recipe limits', () => {
		const pool = new ParticlePool(32);
		emit(pool, recipe, 0, 0, 0, 'full', sequence());
		for (const slot of slots(pool)) {
			expect(Math.abs(pool.get(slot, FIELD.SPIN))).toBeLessThanOrEqual(1);
			expect(Math.abs(pool.get(slot, FIELD.SPIN_RATE))).toBeLessThanOrEqual(2);
		}
	});

	it('takes each colour from the recipe', () => {
		const pool = new ParticlePool(32);
		emit(pool, recipe, 0, 0, 0, 'full', sequence());
		const reds = slots(pool).filter((slot) => pool.get(slot, FIELD.R) === 1);
		const greens = slots(pool).filter((slot) => pool.get(slot, FIELD.G) === 1);
		expect(reds.length).toBeGreaterThan(0);
		expect(greens.length).toBeGreaterThan(0);
		expect(reds.length + greens.length).toBe(8);
	});

	it('gives every second particle the tint', () => {
		const pool = new ParticlePool(32);
		emit(pool, recipe, 0, 0, 0, 'full', sequence(), '#0000ff');
		const [, , blue] = linearRgb('#0000ff');
		const tinted = slots(pool).filter((slot) => pool.get(slot, FIELD.B) === blue);
		expect(tinted).toHaveLength(4);
	});
});

describe('emit with the fade', () => {
	it('spawns a small number of particles', () => {
		const pool = new ParticlePool(32);
		expect(emit(pool, recipe, 0, 0, 0, 'fade', sequence())).toBe(FADE_COUNT);
		expect(emit(pool, { ...recipe, count: 2 }, 0, 0, 0, 'fade', sequence())).toBe(2);
	});

	it('gives the particles no travel', () => {
		const pool = new ParticlePool(32);
		emit(pool, recipe, 1, 2, 3, 'fade', sequence());
		const before = Array.from(pool.data.subarray(0, pool.count * FIELD.STRIDE));
		pool.step(FADE_SECONDS / 2);
		for (const slot of slots(pool)) {
			const at = slot * FIELD.STRIDE;
			expect(pool.get(slot, FIELD.X)).toBe(before[at + FIELD.X]);
			expect(pool.get(slot, FIELD.Y)).toBe(before[at + FIELD.Y]);
			expect(pool.get(slot, FIELD.Z)).toBe(before[at + FIELD.Z]);
			expect(pool.get(slot, FIELD.SPIN)).toBe(before[at + FIELD.SPIN]);
		}
	});

	it('holds one size and fades in and out over a short life', () => {
		const pool = new ParticlePool(32);
		emit(pool, recipe, 0, 0, 0, 'fade', sequence());
		for (const slot of slots(pool)) {
			const peak = pool.get(slot, FIELD.SIZE_PEAK);
			expect(pool.get(slot, FIELD.SIZE_START)).toBe(peak);
			expect(pool.get(slot, FIELD.SIZE_END)).toBe(peak);
			expect(pool.get(slot, FIELD.LIFE)).toBeCloseTo(FADE_SECONDS);
			expect(pool.get(slot, FIELD.ALPHA)).toBe(0);
		}
		pool.step(FADE_SECONDS);
		expect(pool.count).toBe(0);
	});
});
