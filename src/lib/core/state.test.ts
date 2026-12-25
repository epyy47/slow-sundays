import { describe, expect, it } from 'vitest';
import { createInitialState, reconcileState } from './state.ts';

const plots = [
	{ id: 'a', tile: { column: 0, row: 0 } },
	{ id: 'b', tile: { column: 1, row: 0 } }
];

describe('createInitialState', () => {
	it('starts with no coins, an empty inventory and every plot empty', () => {
		expect(createInitialState(plots, 7000)).toMatchObject({
			coins: 0,
			plots: { a: null, b: null },
			inventory: {}
		});
	});

	it('starts the game clock at zero and records the device time', () => {
		expect(createInitialState(plots, 7000).clock).toEqual({ gameTime: 0, lastSeen: 7000 });
	});
});

describe('reconcileState', () => {
	const saved = {
		clock: { gameTime: 500, lastSeen: 9000 },
		coins: 7,
		plots: { a: { cropId: 'fast', plantedAt: 100 }, old: null },
		inventory: { fast: 2 }
	};

	it('adds each missing plot as an empty plot and keeps the saved plots', () => {
		expect(reconcileState(saved, plots)).toEqual({
			...saved,
			plots: { a: { cropId: 'fast', plantedAt: 100 }, old: null, b: null }
		});
	});
});
