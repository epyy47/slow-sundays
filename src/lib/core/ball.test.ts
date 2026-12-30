import { describe, expect, it } from 'vitest';
import { rollBall, type Ball } from './ball.ts';

const room = { minX: -4, maxX: 4, minZ: -4, maxZ: 4 };
const crate = { minX: 1, maxX: 2, minZ: -1, maxZ: 1 };
const ball = (change: Partial<Ball> = {}): Ball => ({
	x: 0,
	z: 0,
	speedX: 0,
	speedZ: 0,
	radius: 0.2,
	...change
});

function run(target: Ball, seconds: number) {
	for (let time = 0; time < seconds; time += 1 / 60) rollBall(target, 1 / 60, room, [crate]);
}

describe('rollBall', () => {
	it('bounces off furniture instead of passing through it', () => {
		const thrown = ball({ speedX: 6 });
		let furthest = 0;
		for (let frame = 0; frame < 120; frame++) {
			rollBall(thrown, 1 / 60, room, [crate]);
			furthest = Math.max(furthest, thrown.x);
		}
		expect(furthest).toBeLessThanOrEqual(0.8 + 1e-9);
		expect(thrown.x).toBeLessThan(0.7);
	});

	it('stays in the room and comes to rest', () => {
		const thrown = ball({ speedX: -9, speedZ: 7 });
		run(thrown, 8);
		expect(Math.abs(thrown.x)).toBeLessThanOrEqual(3.8);
		expect(Math.abs(thrown.z)).toBeLessThanOrEqual(3.8);
		expect(rollBall(thrown, 1 / 60, room, [crate])).toBe(false);
	});

	it('makes way for the cat', () => {
		const resting = ball({ x: 0.3 });
		rollBall(resting, 1 / 60, room, [crate], { x: 0, z: 0, radius: 0.4 });
		expect(resting.x).toBeGreaterThanOrEqual(0.6);
	});
});
