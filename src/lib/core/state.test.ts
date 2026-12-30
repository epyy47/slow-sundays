import { describe, expect, it } from 'vitest';
import { createInitialState, reconcileState } from './state.ts';

const pets = [
	{
		id: 'cat',
		coat: 'ginger' as const,
		stroke: { bond: 2, happiness: 10, cooldownMs: 100 },
		bondLevels: [0, 20],
		decayMs: 1000,
		happyAt: 50,
		happyBondMultiplier: 2
	}
];

describe('createInitialState', () => {
	it('starts with an empty inventory', () => {
		expect(createInitialState(pets, 7000).inventory).toEqual({});
	});

	it('starts the game clock at zero and records the device time', () => {
		expect(createInitialState(pets, 7000).clock).toEqual({ gameTime: 0, lastSeen: 7000 });
	});

	it('starts every pet with no happiness, no bond and no cooldowns', () => {
		expect(createInitialState(pets, 7000).pets).toEqual({
			cat: { happiness: 0, happinessAt: 0, bond: 0, readyAt: {} }
		});
	});
});

describe('reconcileState', () => {
	const saved = {
		clock: { gameTime: 500, lastSeen: 9000 },
		inventory: { kibble: 2 },
		pets: {}
	};

	it('adds each missing pet as a new pet and keeps the saved pets', () => {
		const cat = { happiness: 40, happinessAt: 300, bond: 12, readyAt: { stroke: 600 } };
		const gone = { happiness: 1, happinessAt: 2, bond: 3, readyAt: {} };
		expect(reconcileState(saved, pets).pets).toEqual({
			cat: { happiness: 0, happinessAt: 0, bond: 0, readyAt: {} }
		});
		expect(reconcileState({ ...saved, pets: { cat, gone } }, pets).pets).toEqual({ cat, gone });
	});
});
