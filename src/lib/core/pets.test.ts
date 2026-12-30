import { describe, expect, it } from 'vitest';
import { cooldownRemaining, MAX_HAPPINESS, petStatus } from './pets.ts';

const definition = {
	id: 'cat',
	coat: 'ginger' as const,
	homeTile: { column: 2, row: 2 },
	stroke: { bond: 2, happiness: 10, cooldownMs: 100 },
	bondLevels: [0, 20, 60],
	decayMs: 1000,
	happyAt: 50,
	happyBondMultiplier: 2
};

function pet(overrides = {}) {
	return { happiness: 80, happinessAt: 500, bond: 0, readyAt: {}, ...overrides };
}

describe('petStatus', () => {
	it('reports the stored happiness at the time it was stored', () => {
		expect(MAX_HAPPINESS).toBe(100);
		expect(petStatus(pet(), definition, 500).happiness).toBe(80);
	});

	it('loses happiness in a straight line over the decay time', () => {
		expect(petStatus(pet(), definition, 750).happiness).toBe(55);
		expect(petStatus(pet({ happiness: 100 }), definition, 1000).happiness).toBe(50);
	});

	it('stops at no happiness', () => {
		expect(petStatus(pet(), definition, 1300).happiness).toBe(0);
		expect(petStatus(pet(), definition, 99_000).happiness).toBe(0);
	});

	it('gains no happiness for a game time before the stored time', () => {
		expect(petStatus(pet(), definition, 100).happiness).toBe(80);
	});

	it('reports a happy pet at the happy mark and above', () => {
		expect(petStatus(pet(), definition, 800).happy).toBe(true);
		expect(petStatus(pet(), definition, 801).happy).toBe(false);
	});

	it.each([
		[0, 1],
		[19, 1],
		[20, 2],
		[59, 2],
		[60, 3],
		[900, 3]
	])('reports a bond of %s as level %s', (bond, level) => {
		expect(petStatus(pet({ bond }), definition, 500).bondLevel).toBe(level);
	});

	it.each([
		[0, 0],
		[5, 0.25],
		[20, 0],
		[50, 0.75],
		[60, 1],
		[900, 1]
	])('reports a bond of %s as progress %s toward the next level', (bond, progress) => {
		expect(petStatus(pet({ bond }), definition, 500).bondProgress).toBe(progress);
	});
});

describe('cooldownRemaining', () => {
	it('reports the time left until a kind of interaction is ready', () => {
		expect(cooldownRemaining(pet({ readyAt: { stroke: 900 } }), 'stroke', 600)).toBe(300);
	});

	it('reports no time left once the kind is ready', () => {
		expect(cooldownRemaining(pet({ readyAt: { stroke: 900 } }), 'stroke', 900)).toBe(0);
		expect(cooldownRemaining(pet({ readyAt: { stroke: 900 } }), 'stroke', 5000)).toBe(0);
	});

	it('reports no time left for a kind never used', () => {
		expect(cooldownRemaining(pet(), 'toy', 600)).toBe(0);
	});
});
