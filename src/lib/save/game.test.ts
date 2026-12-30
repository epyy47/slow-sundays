import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import type { GameState } from '#lib/core/state.ts';
import { loadGame, saveGame } from './game.ts';
import { createIndexedDbStore } from './indexeddb.ts';
import type { SaveKey, SaveStore } from './store.ts';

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

const newCat = { happiness: 0, happinessAt: 0, bond: 0, readyAt: {} };

const saved: GameState = {
	clock: { gameTime: 500, lastSeen: 9000 },
	coins: 7,
	plots: { a: { cropId: 'fast', plantedAt: 100 } },
	inventory: { fast: 2 },
	pets: { cat: { happiness: 40, happinessAt: 300, bond: 12, readyAt: { stroke: 600 } } }
};

function memoryStore(initial: Partial<Record<SaveKey, unknown>> = {}) {
	const data = new Map<SaveKey, unknown>(Object.entries(initial) as [SaveKey, unknown][]);
	const store: SaveStore = {
		read: (key) => Promise.resolve(data.get(key)),
		write: (key, value) => {
			data.set(key, value);
			return Promise.resolve();
		}
	};
	return { store, data };
}

describe('loadGame', () => {
	it('returns a new game for an empty store', async () => {
		const { store } = memoryStore();
		expect(await loadGame(store, world, 7000)).toEqual({
			status: 'empty',
			state: {
				clock: { gameTime: 0, lastSeen: 7000 },
				coins: 0,
				plots: { a: null, b: null },
				inventory: {},
				pets: { cat: newCat }
			}
		});
	});

	it('returns the saved state with the clock advanced and the plots reconciled', async () => {
		const { store } = memoryStore({ main: { version: 2, savedAt: 9000, state: saved } });
		expect(await loadGame(store, world, 9300)).toEqual({
			status: 'loaded',
			state: {
				...saved,
				clock: { gameTime: 800, lastSeen: 9300 },
				plots: { a: { cropId: 'fast', plantedAt: 100 }, b: null }
			}
		});
	});

	it('adds each missing pet to a save from version 1', async () => {
		const state = {
			clock: saved.clock,
			coins: saved.coins,
			plots: saved.plots,
			inventory: saved.inventory
		};
		const { store } = memoryStore({ main: { version: 1, savedAt: 9000, state } });
		expect(await loadGame(store, world, 9300)).toEqual({
			status: 'loaded',
			state: {
				clock: { gameTime: 800, lastSeen: 9300 },
				coins: 7,
				plots: { a: { cropId: 'fast', plantedAt: 100 }, b: null },
				inventory: { fast: 2 },
				pets: { cat: newCat }
			}
		});
	});

	it('copies an unreadable save to the backup and returns a new game', async () => {
		const broken = { version: 2, savedAt: 9000, state: { coins: 'many' } };
		const { store, data } = memoryStore({ main: broken });
		expect(await loadGame(store, world, 7000)).toEqual({
			status: 'unreadable',
			state: {
				clock: { gameTime: 0, lastSeen: 7000 },
				coins: 0,
				plots: { a: null, b: null },
				inventory: {},
				pets: { cat: newCat }
			}
		});
		expect(data.get('backup')).toEqual(broken);
		expect(data.get('main')).toEqual(broken);
	});

	it('returns no state for a newer save and leaves the store as it is', async () => {
		const newer = { version: 3, savedAt: 9000, state: { future: true } };
		const { store, data } = memoryStore({ main: newer });
		expect(await loadGame(store, world, 7000)).toEqual({ status: 'newer' });
		expect(data.get('main')).toEqual(newer);
		expect(data.has('backup')).toBe(false);
	});

	it('writes no backup for an empty store', async () => {
		const { store, data } = memoryStore();
		await loadGame(store, world, 7000);
		expect(data.has('backup')).toBe(false);
	});
});

describe('saveGame', () => {
	it('writes the save file to the main key', async () => {
		const { store, data } = memoryStore();
		await saveGame(store, saved, 9500);
		expect(data.get('main')).toEqual({ version: 2, savedAt: 9500, state: saved });
	});

	it('gives the same state back from IndexedDB', async () => {
		const factory = new IDBFactory();
		const state = { ...saved, plots: { a: saved.plots.a, b: null } };
		await saveGame(createIndexedDbStore(factory), state, 9000);
		const game = await loadGame(createIndexedDbStore(factory), world, 9000);
		expect(game).toEqual({ status: 'loaded', state });
	});
});
