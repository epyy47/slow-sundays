import { describe, expect, it } from 'vitest';
import { applyCommand, type Content } from './commands.ts';
import type { GameState } from './state.ts';

const content = {
	crops: [
		{ id: 'fast', growMs: 1000, sellPrice: 3 },
		{ id: 'slow', growMs: 5000, sellPrice: 10 }
	],
	items: [
		{
			id: 'snack',
			kind: 'food',
			price: 4,
			bond: 5,
			happiness: 30,
			cooldownMs: 200,
			consumable: true
		},
		{
			id: 'feast',
			kind: 'treat',
			price: 9,
			bond: 10,
			happiness: 100,
			cooldownMs: 600,
			consumable: true
		},
		{
			id: 'ball',
			kind: 'toy',
			price: 20,
			bond: 8,
			happiness: 25,
			cooldownMs: 100,
			consumable: false
		}
	],
	furniture: [
		{ id: 'perch', activity: 'climb', kind: 'climb', bond: 4, happiness: 15, cooldownMs: 300 }
	],
	pets: [
		{
			id: 'cat',
			coat: 'ginger' as const,
			homeTile: { column: 2, row: 2 },
			stroke: { bond: 2, happiness: 10, cooldownMs: 50 },
			bondLevels: [0, 20, 60],
			decayMs: 1000,
			happyAt: 50,
			happyBondMultiplier: 3
		}
	]
} satisfies Content;

const newCat = { happiness: 0, happinessAt: 0, bond: 0, readyAt: {} };

function state(overrides: Partial<GameState> = {}): GameState {
	return {
		clock: { gameTime: 0, lastSeen: 0 },
		coins: 0,
		plots: { a: null, b: null },
		inventory: {},
		pets: { cat: newCat },
		...overrides
	};
}

describe('plant', () => {
	it('records the crop and the plant time in game time and advances the clock', () => {
		const result = applyCommand(
			state({ clock: { gameTime: 200, lastSeen: 10_000 } }),
			{ type: 'plant', plotId: 'a', cropId: 'fast' },
			10_300,
			content
		);
		expect(result).toEqual({
			ok: true,
			state: state({
				clock: { gameTime: 500, lastSeen: 10_300 },
				plots: { a: { cropId: 'fast', plantedAt: 500 }, b: null }
			})
		});
	});

	it('rejects an unknown plot', () => {
		const result = applyCommand(
			state(),
			{ type: 'plant', plotId: 'z', cropId: 'fast' },
			500,
			content
		);
		expect(result).toMatchObject({ ok: false, reason: 'unknown-plot' });
	});

	it('rejects an unknown crop', () => {
		const result = applyCommand(
			state(),
			{ type: 'plant', plotId: 'a', cropId: 'zzz' },
			500,
			content
		);
		expect(result).toMatchObject({ ok: false, reason: 'unknown-crop' });
	});

	it('rejects an occupied plot', () => {
		const planted = state({ plots: { a: { cropId: 'slow', plantedAt: 0 }, b: null } });
		const result = applyCommand(
			planted,
			{ type: 'plant', plotId: 'a', cropId: 'fast' },
			500,
			content
		);
		expect(result).toMatchObject({ ok: false, reason: 'plot-occupied' });
	});
});

describe('harvest', () => {
	const planted = state({
		plots: { a: { cropId: 'fast', plantedAt: 0 }, b: null },
		inventory: { fast: 2 }
	});

	it('empties a ready plot and adds the crop to the inventory', () => {
		const result = applyCommand(planted, { type: 'harvest', plotId: 'a' }, 1000, content);
		expect(result).toEqual({
			ok: true,
			state: state({
				clock: { gameTime: 1000, lastSeen: 1000 },
				plots: { a: null, b: null },
				inventory: { fast: 3 }
			})
		});
	});

	it('starts the inventory count for a first harvest', () => {
		const first = state({ plots: { a: { cropId: 'slow', plantedAt: 0 }, b: null } });
		const result = applyCommand(first, { type: 'harvest', plotId: 'a' }, 5000, content);
		expect(result).toMatchObject({ ok: true, state: { inventory: { slow: 1 } } });
	});

	it('rejects an unknown plot', () => {
		const result = applyCommand(planted, { type: 'harvest', plotId: 'z' }, 1000, content);
		expect(result).toMatchObject({ ok: false, reason: 'unknown-plot' });
	});

	it('rejects an empty plot', () => {
		const result = applyCommand(planted, { type: 'harvest', plotId: 'b' }, 1000, content);
		expect(result).toMatchObject({ ok: false, reason: 'plot-empty' });
	});

	it('rejects a plot that is still growing', () => {
		const result = applyCommand(planted, { type: 'harvest', plotId: 'a' }, 999, content);
		expect(result).toMatchObject({ ok: false, reason: 'not-ready' });
	});
});

describe('sell', () => {
	const stocked = state({ coins: 5, inventory: { fast: 3, slow: 1 } });

	it('removes the quantity and adds the coins', () => {
		const result = applyCommand(stocked, { type: 'sell', cropId: 'fast', quantity: 2 }, 0, content);
		expect(result).toEqual({
			ok: true,
			state: state({ coins: 11, inventory: { fast: 1, slow: 1 } })
		});
	});

	it('rejects an unknown crop', () => {
		const result = applyCommand(stocked, { type: 'sell', cropId: 'zzz', quantity: 1 }, 0, content);
		expect(result).toMatchObject({ ok: false, reason: 'unknown-crop' });
	});

	it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
		'rejects a quantity of %s',
		(quantity) => {
			const result = applyCommand(stocked, { type: 'sell', cropId: 'fast', quantity }, 0, content);
			expect(result).toMatchObject({ ok: false, reason: 'invalid-quantity' });
		}
	);

	it('rejects a quantity above the stock', () => {
		const result = applyCommand(stocked, { type: 'sell', cropId: 'fast', quantity: 4 }, 0, content);
		expect(result).toMatchObject({ ok: false, reason: 'not-enough-stock' });
	});

	it('rejects a crop with no stock', () => {
		const result = applyCommand(state(), { type: 'sell', cropId: 'fast', quantity: 1 }, 0, content);
		expect(result).toMatchObject({ ok: false, reason: 'not-enough-stock' });
	});
});

describe('buy', () => {
	const rich = state({ coins: 50, inventory: { snack: 1 } });

	it('takes the coins and adds the items to the inventory', () => {
		const result = applyCommand(rich, { type: 'buy', itemId: 'snack', quantity: 3 }, 0, content);
		expect(result).toEqual({ ok: true, state: state({ coins: 38, inventory: { snack: 4 } }) });
	});

	it('rejects an unknown item', () => {
		const result = applyCommand(rich, { type: 'buy', itemId: 'zzz', quantity: 1 }, 0, content);
		expect(result).toMatchObject({ ok: false, reason: 'unknown-item' });
	});

	it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
		'rejects a quantity of %s',
		(quantity) => {
			const result = applyCommand(rich, { type: 'buy', itemId: 'snack', quantity }, 0, content);
			expect(result).toMatchObject({ ok: false, reason: 'invalid-quantity' });
		}
	);

	it('buys one of an item that is not used up', () => {
		const result = applyCommand(rich, { type: 'buy', itemId: 'ball', quantity: 1 }, 0, content);
		expect(result).toMatchObject({
			ok: true,
			state: { coins: 30, inventory: { snack: 1, ball: 1 } }
		});
	});

	it('rejects more than one of an item that is not used up', () => {
		const result = applyCommand(rich, { type: 'buy', itemId: 'ball', quantity: 2 }, 0, content);
		expect(result).toMatchObject({ ok: false, reason: 'invalid-quantity' });
	});

	it('rejects an item that is not used up and is already owned', () => {
		const owner = state({ coins: 50, inventory: { ball: 1 } });
		const result = applyCommand(owner, { type: 'buy', itemId: 'ball', quantity: 1 }, 0, content);
		expect(result).toMatchObject({ ok: false, reason: 'already-owned' });
	});

	it('rejects a price above the coins', () => {
		const result = applyCommand(rich, { type: 'buy', itemId: 'snack', quantity: 13 }, 0, content);
		expect(result).toMatchObject({ ok: false, reason: 'not-enough-coins' });
	});

	it('spends every coin for an exact price', () => {
		const exact = state({ coins: 8 });
		const result = applyCommand(exact, { type: 'buy', itemId: 'snack', quantity: 2 }, 0, content);
		expect(result).toMatchObject({ ok: true, state: { coins: 0, inventory: { snack: 2 } } });
	});
});

describe('give', () => {
	const cat = { happiness: 60, happinessAt: 0, bond: 7, readyAt: { stroke: 450 } };
	const stocked = state({ inventory: { snack: 2, feast: 1, ball: 1 }, pets: { cat } });

	it('uses up one item, lifts the happiness and the bond and starts the cooldown', () => {
		const result = applyCommand(
			stocked,
			{ type: 'give', petId: 'cat', itemId: 'snack' },
			400,
			content
		);
		expect(result).toEqual({
			ok: true,
			state: state({
				clock: { gameTime: 400, lastSeen: 400 },
				inventory: { snack: 1, feast: 1, ball: 1 },
				pets: {
					cat: { happiness: 50, happinessAt: 400, bond: 12, readyAt: { stroke: 450, food: 600 } }
				}
			})
		});
	});

	it('keeps an item that is not used up', () => {
		const result = applyCommand(
			stocked,
			{ type: 'give', petId: 'cat', itemId: 'ball' },
			400,
			content
		);
		expect(result).toMatchObject({
			ok: true,
			state: {
				inventory: { ball: 1 },
				pets: { cat: { happiness: 45, bond: 15, readyAt: { stroke: 450, toy: 500 } } }
			}
		});
	});

	it('multiplies the bond for a pet that is happy before the gift', () => {
		const at50 = applyCommand(
			stocked,
			{ type: 'give', petId: 'cat', itemId: 'snack' },
			100,
			content
		);
		expect(at50).toMatchObject({ ok: true, state: { pets: { cat: { happiness: 80, bond: 22 } } } });
		const at49 = applyCommand(
			stocked,
			{ type: 'give', petId: 'cat', itemId: 'snack' },
			110,
			content
		);
		expect(at49).toMatchObject({ ok: true, state: { pets: { cat: { happiness: 79, bond: 12 } } } });
	});

	it('stops the happiness at the maximum', () => {
		const result = applyCommand(
			stocked,
			{ type: 'give', petId: 'cat', itemId: 'feast' },
			400,
			content
		);
		expect(result).toMatchObject({
			ok: true,
			state: { pets: { cat: { happiness: 100, happinessAt: 400, bond: 17 } } }
		});
	});

	it('rejects a pet that is not in the state', () => {
		const result = applyCommand(
			state({ inventory: { snack: 1 }, pets: {} }),
			{ type: 'give', petId: 'cat', itemId: 'snack' },
			400,
			content
		);
		expect(result).toMatchObject({ ok: false, reason: 'unknown-pet' });
	});

	it('rejects a pet that is not in the content', () => {
		const result = applyCommand(
			state({ inventory: { snack: 1 }, pets: { cat, dog: cat } }),
			{ type: 'give', petId: 'dog', itemId: 'snack' },
			400,
			content
		);
		expect(result).toMatchObject({ ok: false, reason: 'unknown-pet' });
	});

	it('rejects an unknown item', () => {
		const result = applyCommand(
			stocked,
			{ type: 'give', petId: 'cat', itemId: 'zzz' },
			400,
			content
		);
		expect(result).toMatchObject({ ok: false, reason: 'unknown-item' });
	});

	it('rejects an item with no stock', () => {
		const empty = state({ inventory: { snack: 0 }, pets: { cat } });
		for (const itemId of ['snack', 'feast', 'ball']) {
			const result = applyCommand(empty, { type: 'give', petId: 'cat', itemId }, 400, content);
			expect(result).toMatchObject({ ok: false, reason: 'not-enough-stock' });
		}
	});

	it('rejects a gift while its kind is on cooldown and accepts it after', () => {
		const fed = state({
			inventory: { snack: 2 },
			pets: { cat: { ...cat, readyAt: { food: 401 } } }
		});
		const snack = { type: 'give', petId: 'cat', itemId: 'snack' } as const;
		expect(applyCommand(fed, snack, 400, content)).toMatchObject({
			ok: false,
			reason: 'on-cooldown',
			state: { inventory: { snack: 2 } }
		});
		expect(applyCommand(fed, snack, 401, content)).toMatchObject({ ok: true });
	});
});

describe('stroke', () => {
	const cat = { happiness: 60, happinessAt: 0, bond: 7, readyAt: { food: 900 } };
	const withCat = state({ pets: { cat } });
	const stroke = { type: 'stroke', petId: 'cat' } as const;

	it('lifts the happiness and the bond and starts the cooldown', () => {
		expect(applyCommand(withCat, stroke, 400, content)).toEqual({
			ok: true,
			state: state({
				clock: { gameTime: 400, lastSeen: 400 },
				pets: {
					cat: { happiness: 30, happinessAt: 400, bond: 9, readyAt: { food: 900, stroke: 450 } }
				}
			})
		});
	});

	it('rejects a pet that is not in the state', () => {
		const result = applyCommand(state({ pets: {} }), stroke, 400, content);
		expect(result).toMatchObject({ ok: false, reason: 'unknown-pet' });
	});

	it('rejects a pet that is not in the content', () => {
		const result = applyCommand(
			state({ pets: { cat, dog: cat } }),
			{ type: 'stroke', petId: 'dog' },
			400,
			content
		);
		expect(result).toMatchObject({ ok: false, reason: 'unknown-pet' });
	});

	it('rejects a stroke on cooldown and accepts it after', () => {
		const stroked = state({ pets: { cat: { ...cat, readyAt: { stroke: 401 } } } });
		expect(applyCommand(stroked, stroke, 400, content)).toMatchObject({
			ok: false,
			reason: 'on-cooldown'
		});
		expect(applyCommand(stroked, stroke, 401, content)).toMatchObject({ ok: true });
	});
});

describe('applyCommand', () => {
	function frozen(): GameState {
		const base = state({
			coins: 5,
			plots: { a: { cropId: 'fast', plantedAt: 0 }, b: null },
			inventory: { fast: 3, snack: 1 },
			pets: { cat: { happiness: 60, happinessAt: 0, bond: 7, readyAt: { toy: 100 } } }
		});
		Object.freeze(base.clock);
		Object.freeze(base.plots.a);
		Object.freeze(base.plots);
		Object.freeze(base.inventory);
		Object.freeze(base.pets.cat.readyAt);
		Object.freeze(base.pets.cat);
		Object.freeze(base.pets);
		return Object.freeze(base);
	}

	it.each([
		{ type: 'plant', plotId: 'b', cropId: 'slow' },
		{ type: 'harvest', plotId: 'a' },
		{ type: 'sell', cropId: 'fast', quantity: 1 },
		{ type: 'buy', itemId: 'snack', quantity: 1 },
		{ type: 'give', petId: 'cat', itemId: 'snack' },
		{ type: 'stroke', petId: 'cat' }
	] as const)('leaves the input state unchanged for $type', (command) => {
		const input = frozen();
		const result = applyCommand(input, command, 1000, content);
		expect(result.ok).toBe(true);
		expect(input).toEqual(frozen());
	});
});

describe('clock policy', () => {
	const HOUR = 3_600_000;
	const start = 10_000;
	const fresh = state({ clock: { gameTime: 0, lastSeen: start } });
	const harvestA = { type: 'harvest', plotId: 'a' } as const;

	it('returns the advanced clock with a rejection', () => {
		const result = applyCommand(fresh, harvestA, start + 300, content);
		expect(result).toEqual({
			ok: false,
			reason: 'plot-empty',
			state: state({ clock: { gameTime: 300, lastSeen: start + 300 } })
		});
	});

	it.each([
		[{ type: 'buy', itemId: 'zzz', quantity: 1 }, 'unknown-item'],
		[{ type: 'give', petId: 'zzz', itemId: 'snack' }, 'unknown-pet'],
		[{ type: 'stroke', petId: 'zzz' }, 'unknown-pet']
	] as const)('returns the advanced clock with a rejected $0.type', (command, reason) => {
		const result = applyCommand(fresh, command, start + 300, content);
		expect(result).toEqual({
			ok: false,
			reason,
			state: state({ clock: { gameTime: 300, lastSeen: start + 300 } })
		});
	});

	it('measures pet cooldowns in game time', () => {
		const stroke = { type: 'stroke', petId: 'cat' } as const;
		const first = applyCommand(fresh, stroke, start, content);
		const back = applyCommand(first.state, stroke, start - HOUR, content);
		expect(back).toMatchObject({ ok: false, reason: 'on-cooldown' });
		const early = applyCommand(back.state, stroke, start - HOUR + 49, content);
		expect(early).toMatchObject({ ok: false, reason: 'on-cooldown' });
		const ready = applyCommand(early.state, stroke, start - HOUR + 50, content);
		expect(ready).toMatchObject({ ok: true, state: { pets: { cat: { bond: 4 } } } });
	});

	it('pauses growth for a backward clock and resumes from the new device time', () => {
		const planted = applyCommand(
			fresh,
			{ type: 'plant', plotId: 'a', cropId: 'fast' },
			start,
			content
		);
		const back = applyCommand(planted.state, harvestA, start - HOUR, content);
		expect(back).toMatchObject({ ok: false, reason: 'not-ready' });
		const early = applyCommand(back.state, harvestA, start - HOUR + 999, content);
		expect(early).toMatchObject({ ok: false, reason: 'not-ready' });
		const ready = applyCommand(early.state, harvestA, start - HOUR + 1000, content);
		expect(ready).toMatchObject({ ok: true, state: { inventory: { fast: 1 } } });
	});

	it('caps one offline gap at 24 hours', () => {
		const planted = applyCommand(
			fresh,
			{ type: 'plant', plotId: 'a', cropId: 'slow' },
			start,
			content
		);
		const later = applyCommand(planted.state, harvestA, start + 9000 * HOUR, content);
		expect(later).toMatchObject({
			ok: true,
			state: {
				clock: { gameTime: 24 * HOUR, lastSeen: start + 9000 * HOUR },
				inventory: { slow: 1 }
			}
		});
	});
});

describe('use', () => {
	it('gives bond and happiness, then starts the cooldown', () => {
		const command = { type: 'use', petId: 'cat', furnitureId: 'perch' } as const;
		const first = applyCommand(state(), command, 0, content);
		expect(first.ok).toBe(true);
		expect(first.state.pets.cat).toEqual({
			happiness: 15,
			happinessAt: 0,
			bond: 4,
			readyAt: { climb: 300 }
		});
		expect(applyCommand(first.state, command, 100, content)).toMatchObject({
			ok: false,
			reason: 'on-cooldown'
		});
	});

	it('rejects furniture that does not exist', () => {
		const command = { type: 'use', petId: 'cat', furnitureId: 'moon' } as const;
		expect(applyCommand(state(), command, 0, content)).toMatchObject({
			ok: false,
			reason: 'unknown-furniture'
		});
	});
});
