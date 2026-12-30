import { describe, expect, it } from 'vitest';
import { applyCommand, type Content } from './commands.ts';
import type { GameState } from './state.ts';

const content = {
	items: [
		{
			id: 'snack',
			kind: 'food',
			bond: 5,
			happiness: 30,
			cooldownMs: 200,
			consumable: true
		},
		{
			id: 'feast',
			kind: 'treat',
			bond: 10,
			happiness: 100,
			cooldownMs: 600,
			consumable: true
		},
		{
			id: 'ball',
			kind: 'toy',
			bond: 8,
			happiness: 25,
			cooldownMs: 100,
			consumable: false
		}
	],
	furniture: [{ id: 'perch', kind: 'climb', bond: 4, happiness: 15, cooldownMs: 300 }],
	pets: [
		{
			id: 'cat',
			coat: 'ginger' as const,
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
		inventory: {},
		pets: { cat: newCat },
		...overrides
	};
}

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
			inventory: { snack: 1 },
			pets: { cat: { happiness: 60, happinessAt: 0, bond: 7, readyAt: { toy: 100 } } }
		});
		Object.freeze(base.clock);
		Object.freeze(base.inventory);
		Object.freeze(base.pets.cat.readyAt);
		Object.freeze(base.pets.cat);
		Object.freeze(base.pets);
		return Object.freeze(base);
	}

	it.each([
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
	const climb = { type: 'use', petId: 'cat', furnitureId: 'perch' } as const;

	it.each([
		[{ type: 'give', petId: 'zzz', itemId: 'snack' }, 'unknown-pet'],
		[{ type: 'stroke', petId: 'zzz' }, 'unknown-pet'],
		[{ type: 'use', petId: 'cat', furnitureId: 'zzz' }, 'unknown-furniture']
	] as const)('returns the advanced clock with a rejected $0.type', (command, reason) => {
		const result = applyCommand(fresh, command, start + 300, content);
		expect(result).toEqual({
			ok: false,
			reason,
			state: state({ clock: { gameTime: 300, lastSeen: start + 300 } })
		});
	});

	it('pauses a cooldown for a backward clock and resumes from the new device time', () => {
		const climbed = applyCommand(fresh, climb, start, content);
		const back = applyCommand(climbed.state, climb, start - HOUR, content);
		expect(back).toMatchObject({ ok: false, reason: 'on-cooldown' });
		const early = applyCommand(back.state, climb, start - HOUR + 299, content);
		expect(early).toMatchObject({ ok: false, reason: 'on-cooldown' });
		const ready = applyCommand(early.state, climb, start - HOUR + 300, content);
		expect(ready).toMatchObject({ ok: true });
	});

	it('caps one offline gap at 24 hours', () => {
		const later = applyCommand(fresh, climb, start + 9000 * HOUR, content);
		expect(later).toMatchObject({
			ok: true,
			state: { clock: { gameTime: 24 * HOUR, lastSeen: start + 9000 * HOUR } }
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
