import { describe, expect, it } from 'vitest';
import { createInitialState, reconcileState } from './state.ts';

const world = {
	plots: [
		{ id: 'a', tile: { column: 0, row: 0 } },
		{ id: 'b', tile: { column: 1, row: 0 } }
	],
	pets: [
		{
			id: 'cat',
			coat: 'ginger' as const,
			homeTile: { column: 2, row: 2 },
			stroke: { bond: 2, happiness: 10, cooldownMs: 100 },
			bondLevels: [0, 20],
			decayMs: 1000,
			happyAt: 50,
			happyBondMultiplier: 2
		}
	]
};

describe('createInitialState', () => {
	it('starts with no coins, an empty inventory and every plot empty', () => {
		expect(createInitialState(world, 7000)).toMatchObject({
			coins: 0,
			plots: { a: null, b: null },
			inventory: {}
		});
	});

	it('starts the game clock at zero and records the device time', () => {
		expect(createInitialState(world, 7000).clock).toEqual({ gameTime: 0, lastSeen: 7000 });
	});

	it('starts every pet with no happiness, no bond and no cooldowns', () => {
		expect(createInitialState(world, 7000).pets).toEqual({
			cat: { happiness: 0, happinessAt: 0, bond: 0, readyAt: {} }
		});
	});
});

describe('reconcileState', () => {
	const saved = {
		clock: { gameTime: 500, lastSeen: 9000 },
		coins: 7,
		plots: { a: { cropId: 'fast', plantedAt: 100 }, old: null },
		inventory: { fast: 2 },
		pets: {}
	};

	it('adds each missing plot as an empty plot and keeps the saved plots', () => {
		expect(reconcileState(saved, world).plots).toEqual({
			a: { cropId: 'fast', plantedAt: 100 },
			old: null,
			b: null
		});
	});

	it('adds each missing pet as a new pet and keeps the saved pets', () => {
		const cat = { happiness: 40, happinessAt: 300, bond: 12, readyAt: { stroke: 600 } };
		const gone = { happiness: 1, happinessAt: 2, bond: 3, readyAt: {} };
		expect(reconcileState(saved, world).pets).toEqual({
			cat: { happiness: 0, happinessAt: 0, bond: 0, readyAt: {} }
		});
		expect(reconcileState({ ...saved, pets: { cat, gone } }, world).pets).toEqual({ cat, gone });
	});
});
