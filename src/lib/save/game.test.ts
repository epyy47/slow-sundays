import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import type { GameState } from '#lib/core/state.ts';
import { loadGame, saveGame } from './game.ts';
import { createIndexedDbStore } from './indexeddb.ts';
import type { SaveKey, SaveStore } from './store.ts';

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

const newCat = { happiness: 0, happinessAt: 0, bond: 0, readyAt: {} };

const saved: GameState = {
	clock: { gameTime: 500, lastSeen: 9000 },
	inventory: { snack: 2 },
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
		expect(await loadGame(store, pets, 7000)).toEqual({
			status: 'empty',
			state: {
				clock: { gameTime: 0, lastSeen: 7000 },
				inventory: {},
				pets: { cat: newCat }
			}
		});
	});

	it('returns the saved state with the clock advanced', async () => {
		const { store } = memoryStore({ main: { version: 3, savedAt: 9000, state: saved } });
		expect(await loadGame(store, pets, 9300)).toEqual({
			status: 'loaded',
			state: {
				...saved,
				clock: { gameTime: 800, lastSeen: 9300 }
			}
		});
	});

	describe('with a save from the farm game', () => {
		const farm = {
			version: 2,
			savedAt: 9000,
			state: { ...saved, coins: 7, plots: { a: null }, inventory: { radish: 5, snack: 2 } }
		};
		const loaded = {
			status: 'loaded',
			state: { ...saved, clock: { gameTime: 800, lastSeen: 9300 } }
		};

		it('keeps the bond and copies the old save to the backup', async () => {
			const { store, data } = memoryStore({ main: farm });
			expect(await loadGame(store, pets, 9300)).toEqual(loaded);
			expect(data.get('backup')).toEqual(farm);
			expect(data.get('main')).toEqual(farm);
		});

		it('still loads when the backup cannot be written', async () => {
			const { store } = memoryStore({ main: farm });
			store.write = () => Promise.reject(new Error('full'));
			expect(await loadGame(store, pets, 9300)).toEqual(loaded);
		});

		it('adds each missing pet to version 1', async () => {
			const state = { clock: saved.clock, coins: 7, plots: {}, inventory: { snack: 2 } };
			const { store } = memoryStore({ main: { version: 1, savedAt: 9000, state } });
			expect(await loadGame(store, pets, 9300)).toEqual({
				status: 'loaded',
				state: { ...loaded.state, pets: { cat: newCat } }
			});
		});
	});

	it('writes no backup for a current save', async () => {
		const { store, data } = memoryStore({ main: { version: 3, savedAt: 9000, state: saved } });
		await loadGame(store, pets, 9300);
		expect(data.has('backup')).toBe(false);
	});

	it('copies an unreadable save to the backup and returns a new game', async () => {
		const broken = { version: 2, savedAt: 9000, state: { inventory: 'many' } };
		const { store, data } = memoryStore({ main: broken });
		expect(await loadGame(store, pets, 7000)).toEqual({
			status: 'unreadable',
			state: {
				clock: { gameTime: 0, lastSeen: 7000 },
				inventory: {},
				pets: { cat: newCat }
			}
		});
		expect(data.get('backup')).toEqual(broken);
		expect(data.get('main')).toEqual(broken);
	});

	it('returns no state for a newer save and leaves the store as it is', async () => {
		const newer = { version: 4, savedAt: 9000, state: { future: true } };
		const { store, data } = memoryStore({ main: newer });
		expect(await loadGame(store, pets, 7000)).toEqual({ status: 'newer' });
		expect(data.get('main')).toEqual(newer);
		expect(data.has('backup')).toBe(false);
	});

	it('writes no backup for an empty store', async () => {
		const { store, data } = memoryStore();
		await loadGame(store, pets, 7000);
		expect(data.has('backup')).toBe(false);
	});
});

describe('saveGame', () => {
	it('writes the save file to the main key', async () => {
		const { store, data } = memoryStore();
		await saveGame(store, saved, 9500);
		expect(data.get('main')).toEqual({ version: 3, savedAt: 9500, state: saved });
	});

	it('gives the same state back from IndexedDB', async () => {
		const factory = new IDBFactory();
		await saveGame(createIndexedDbStore(factory), saved, 9000);
		const game = await loadGame(createIndexedDbStore(factory), pets, 9000);
		expect(game).toEqual({ status: 'loaded', state: saved });
	});
});
