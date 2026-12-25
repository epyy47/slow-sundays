import { describe, expect, it } from 'vitest';
import { applyCommand } from './commands.ts';
import type { GameState } from './state.ts';

const content = {
	crops: [
		{ id: 'fast', growMs: 1000, sellPrice: 3 },
		{ id: 'slow', growMs: 5000, sellPrice: 10 }
	]
};

function state(overrides: Partial<GameState> = {}): GameState {
	return {
		clock: { gameTime: 0, lastSeen: 0 },
		coins: 0,
		plots: { a: null, b: null },
		inventory: {},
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

describe('applyCommand', () => {
	function frozen(): GameState {
		const base = state({
			coins: 5,
			plots: { a: { cropId: 'fast', plantedAt: 0 }, b: null },
			inventory: { fast: 3 }
		});
		Object.freeze(base.clock);
		Object.freeze(base.plots.a);
		Object.freeze(base.plots);
		Object.freeze(base.inventory);
		return Object.freeze(base);
	}

	it.each([
		{ type: 'plant', plotId: 'b', cropId: 'slow' },
		{ type: 'harvest', plotId: 'a' },
		{ type: 'sell', cropId: 'fast', quantity: 1 }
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
