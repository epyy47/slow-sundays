import { describe, expect, it } from 'vitest';
import { FIELD, ParticlePool, type ParticleInit } from './pool.ts';

function particle(overrides: Partial<ParticleInit> = {}): ParticleInit {
	return {
		x: 0,
		y: 0,
		z: 0,
		vx: 0,
		vy: 0,
		vz: 0,
		gravity: 0,
		drag: 0,
		life: 1,
		sizeStart: 1,
		sizePeak: 1,
		sizeEnd: 1,
		fadeIn: 0,
		fadeOut: 1,
		r: 1,
		g: 1,
		b: 1,
		shape: 0,
		spin: 0,
		spinRate: 0,
		wobble: 0,
		phase: 0,
		...overrides
	};
}

describe('ParticlePool allocation', () => {
	it('starts empty with a fixed capacity', () => {
		const pool = new ParticlePool(4);
		expect(pool.capacity).toBe(4);
		expect(pool.count).toBe(0);
	});

	it('rejects a capacity that is not a positive integer', () => {
		expect(() => new ParticlePool(0)).toThrow(RangeError);
		expect(() => new ParticlePool(1.5)).toThrow(RangeError);
	});

	it('allocates all of its storage up front', () => {
		const pool = new ParticlePool(3);
		const data = pool.data;
		for (let index = 0; index < 3; index++) pool.spawn(particle());
		pool.step(2);
		pool.spawn(particle());
		expect(pool.data).toBe(data);
		expect(data.length).toBe(3 * FIELD.STRIDE);
	});
});

describe('ParticlePool spawn', () => {
	it('puts each spawn in the next slot and counts it as live', () => {
		const pool = new ParticlePool(4);
		expect(pool.spawn(particle())).toBe(0);
		expect(pool.spawn(particle())).toBe(1);
		expect(pool.count).toBe(2);
	});

	it('stores the spawn values with an age of zero', () => {
		const pool = new ParticlePool(2);
		pool.spawn(particle());
		const slot = pool.spawn(particle({ x: 1, y: 2, z: 3, r: 0.25, g: 0.5, b: 0.75, shape: 2 }));
		expect(pool.get(slot, FIELD.X)).toBe(1);
		expect(pool.get(slot, FIELD.Y)).toBe(2);
		expect(pool.get(slot, FIELD.Z)).toBe(3);
		expect(pool.get(slot, FIELD.R)).toBe(0.25);
		expect(pool.get(slot, FIELD.G)).toBe(0.5);
		expect(pool.get(slot, FIELD.B)).toBe(0.75);
		expect(pool.get(slot, FIELD.SHAPE)).toBe(2);
		expect(pool.get(slot, FIELD.AGE)).toBe(0);
	});

	it('shows a new particle at its start size and start alpha before the first step', () => {
		const pool = new ParticlePool(2);
		const solid = pool.spawn(particle({ sizeStart: 0.5 }));
		const fading = pool.spawn(particle({ sizeStart: 0.25, fadeIn: 0.5 }));
		expect(pool.get(solid, FIELD.SIZE)).toBe(0.5);
		expect(pool.get(solid, FIELD.ALPHA)).toBe(1);
		expect(pool.get(fading, FIELD.SIZE)).toBe(0.25);
		expect(pool.get(fading, FIELD.ALPHA)).toBe(0);
	});

	it('ignores a spawn with no lifetime', () => {
		const pool = new ParticlePool(2);
		expect(pool.spawn(particle({ life: 0 }))).toBe(-1);
		expect(pool.count).toBe(0);
	});
});

function column(pool: ParticlePool, field: number): number[] {
	const values: number[] = [];
	for (let slot = 0; slot < pool.count; slot++) values.push(pool.get(slot, field));
	return values.sort((a, b) => a - b);
}

describe('ParticlePool step', () => {
	it('ages each live particle', () => {
		const pool = new ParticlePool(2);
		const slot = pool.spawn(particle({ life: 2 }));
		pool.step(0.5);
		expect(pool.get(slot, FIELD.AGE)).toBeCloseTo(0.5);
	});

	it('moves a particle by its velocity', () => {
		const pool = new ParticlePool(1);
		const slot = pool.spawn(particle({ vx: 2, vy: 4, vz: -2, life: 2 }));
		pool.step(0.5);
		expect(pool.get(slot, FIELD.X)).toBeCloseTo(1);
		expect(pool.get(slot, FIELD.Y)).toBeCloseTo(2);
		expect(pool.get(slot, FIELD.Z)).toBeCloseTo(-1);
	});

	it('pulls a particle down by its gravity', () => {
		const pool = new ParticlePool(1);
		const slot = pool.spawn(particle({ gravity: 10 }));
		pool.step(0.1);
		expect(pool.get(slot, FIELD.VY)).toBeCloseTo(-1);
		expect(pool.get(slot, FIELD.Y)).toBeCloseTo(-0.1);
	});

	it('slows a particle by its drag and never reverses it', () => {
		const pool = new ParticlePool(2);
		const slow = pool.spawn(particle({ vx: 2, drag: 1, life: 9 }));
		const stopped = pool.spawn(particle({ vx: 2, drag: 8, life: 9 }));
		pool.step(0.5);
		expect(pool.get(slow, FIELD.VX)).toBeCloseTo(1);
		expect(pool.get(slow, FIELD.X)).toBeCloseTo(0.5);
		expect(pool.get(stopped, FIELD.VX)).toBe(0);
		expect(pool.get(stopped, FIELD.X)).toBe(0);
	});

	it('turns a particle by its spin rate', () => {
		const pool = new ParticlePool(1);
		const slot = pool.spawn(particle({ spin: 1, spinRate: 2 }));
		pool.step(0.25);
		expect(pool.get(slot, FIELD.SPIN)).toBeCloseTo(1.5);
	});

	it('leaves a particle with no velocity, gravity or wobble in place', () => {
		const pool = new ParticlePool(1);
		const slot = pool.spawn(particle({ x: 1, y: 2, z: 3 }));
		pool.step(0.5);
		expect(pool.get(slot, FIELD.X)).toBe(1);
		expect(pool.get(slot, FIELD.Y)).toBe(2);
		expect(pool.get(slot, FIELD.Z)).toBe(3);
	});

	it('drifts a particle sideways by its wobble', () => {
		const pool = new ParticlePool(1);
		const slot = pool.spawn(particle({ wobble: 1, phase: Math.PI / 2, life: 9 }));
		pool.step(0.001);
		expect(pool.get(slot, FIELD.X)).toBeGreaterThan(0);
		expect(pool.get(slot, FIELD.Y)).toBe(0);
	});
});

describe('ParticlePool size and alpha', () => {
	it('grows to the peak size at a quarter of the life and then goes to the end size', () => {
		const pool = new ParticlePool(1);
		const slot = pool.spawn(particle({ life: 4, sizeStart: 0, sizePeak: 1, sizeEnd: 0.25 }));
		pool.step(0.5);
		expect(pool.get(slot, FIELD.SIZE)).toBeCloseTo(0.5);
		pool.step(0.5);
		expect(pool.get(slot, FIELD.SIZE)).toBeCloseTo(1);
		pool.step(1.5);
		expect(pool.get(slot, FIELD.SIZE)).toBeCloseTo(0.625);
	});

	it('fades in over the first share of the life', () => {
		const pool = new ParticlePool(1);
		const slot = pool.spawn(particle({ life: 4, fadeIn: 0.5 }));
		pool.step(1);
		expect(pool.get(slot, FIELD.ALPHA)).toBeCloseTo(0.5);
		pool.step(1.5);
		expect(pool.get(slot, FIELD.ALPHA)).toBe(1);
	});

	it('fades out from the given share of the life', () => {
		const pool = new ParticlePool(1);
		const slot = pool.spawn(particle({ life: 4, fadeOut: 0.5 }));
		pool.step(2);
		expect(pool.get(slot, FIELD.ALPHA)).toBe(1);
		pool.step(1);
		expect(pool.get(slot, FIELD.ALPHA)).toBeCloseTo(0.5);
	});
});

describe('ParticlePool expiry and reuse', () => {
	it('expires a particle when its age reaches its life', () => {
		const pool = new ParticlePool(2);
		pool.spawn(particle({ life: 1 }));
		pool.step(0.5);
		expect(pool.count).toBe(1);
		pool.step(0.5);
		expect(pool.count).toBe(0);
	});

	it('keeps the survivors packed in the first slots', () => {
		const pool = new ParticlePool(4);
		pool.spawn(particle({ x: 1, life: 1 }));
		pool.spawn(particle({ x: 2, life: 3 }));
		pool.spawn(particle({ x: 3, life: 1 }));
		pool.spawn(particle({ x: 4, life: 3 }));
		pool.step(1.5);
		expect(pool.count).toBe(2);
		expect(column(pool, FIELD.X)).toEqual([2, 4]);
		expect(column(pool, FIELD.AGE)).toEqual([1.5, 1.5]);
	});

	it('expires all particles that end in the same step', () => {
		const pool = new ParticlePool(3);
		for (let index = 0; index < 3; index++) pool.spawn(particle({ life: 1 }));
		pool.step(1);
		expect(pool.count).toBe(0);
	});

	it('reuses a freed slot for the next spawn', () => {
		const pool = new ParticlePool(2);
		pool.spawn(particle({ x: 1, life: 1 }));
		pool.spawn(particle({ x: 2, life: 3 }));
		pool.step(1.5);
		const slot = pool.spawn(particle({ x: 3, life: 3 }));
		expect(slot).toBe(1);
		expect(pool.count).toBe(2);
		expect(column(pool, FIELD.X)).toEqual([2, 3]);
		expect(pool.get(slot, FIELD.AGE)).toBe(0);
	});

	it('empties on clear', () => {
		const pool = new ParticlePool(2);
		pool.spawn(particle());
		pool.spawn(particle());
		pool.clear();
		expect(pool.count).toBe(0);
		expect(pool.spawn(particle())).toBe(0);
	});
});

describe('ParticlePool overflow', () => {
	it('recycles the oldest particle when the pool is full', () => {
		const pool = new ParticlePool(3);
		pool.spawn(particle({ x: 1, life: 9 }));
		pool.step(1);
		pool.spawn(particle({ x: 2, life: 9 }));
		pool.step(1);
		pool.spawn(particle({ x: 3, life: 9 }));
		const slot = pool.spawn(particle({ x: 4, life: 9 }));
		expect(slot).toBe(0);
		expect(pool.count).toBe(3);
		expect(column(pool, FIELD.X)).toEqual([2, 3, 4]);
		expect(pool.get(slot, FIELD.AGE)).toBe(0);
	});

	it('never holds more live particles than its capacity', () => {
		const pool = new ParticlePool(4);
		for (let index = 0; index < 20; index++) {
			pool.spawn(particle({ life: 2 }));
			pool.step(0.1);
			expect(pool.count).toBeLessThanOrEqual(4);
		}
		expect(pool.count).toBe(4);
	});
});
