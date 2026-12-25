import { describe, expect, it } from 'vitest';
import { createInitialState } from './state.ts';

const plots = [
	{ id: 'a', tile: { column: 0, row: 0 } },
	{ id: 'b', tile: { column: 1, row: 0 } }
];

describe('createInitialState', () => {
	it('starts with no coins, an empty inventory and every plot empty', () => {
		expect(createInitialState(plots)).toEqual({
			coins: 0,
			plots: { a: null, b: null },
			inventory: {}
		});
	});
});
