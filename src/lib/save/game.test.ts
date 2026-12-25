import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import type { GameState } from '#lib/core/state.ts';
import { loadGame, saveGame } from './game.ts';
import { createIndexedDbStore } from './indexeddb.ts';
import type { SaveKey, SaveStore } from './store.ts';

const plots = [
	{ id: 'a', tile: { column: 0, row: 0 } },
	{ id: 'b', tile: { column: 1, row: 0 } }
];

const saved: GameState = {
	clock: { gameTime: 500, lastSeen: 9000 },
	coins: 7,
	plots: { a: { cropId: 'fast', plantedAt: 100 } },
	inventory: { fast: 2 }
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
		expect(await loadGame(store, plots, 7000)).toEqual({
			status: 'empty',
			state: {
				clock: { gameTime: 0, lastSeen: 7000 },
				coins: 0,
				plots: { a: null, b: null },
				inventory: {}
			}
		});
	});

	it('returns the saved state with the clock advanced and the plots reconciled', async () => {
		const { store } = memoryStore({ main: { version: 1, savedAt: 9000, state: saved } });
		expect(await loadGame(store, plots, 9300)).toEqual({
			status: 'loaded',
			state: {
				...saved,
				clock: { gameTime: 800, lastSeen: 9300 },
				plots: { a: { cropId: 'fast', plantedAt: 100 }, b: null }
			}
		});
	});

	it('copies an unreadable save to the backup and returns a new game', async () => {
		const broken = { version: 1, savedAt: 9000, state: { coins: 'many' } };
		const { store, data } = memoryStore({ main: broken });
		expect(await loadGame(store, plots, 7000)).toEqual({
			status: 'unreadable',
			state: {
				clock: { gameTime: 0, lastSeen: 7000 },
				coins: 0,
				plots: { a: null, b: null },
				inventory: {}
			}
		});
		expect(data.get('backup')).toEqual(broken);
		expect(data.get('main')).toEqual(broken);
	});

	it('returns no state for a newer save and leaves the store as it is', async () => {
		const newer = { version: 2, savedAt: 9000, state: { future: true } };
		const { store, data } = memoryStore({ main: newer });
		expect(await loadGame(store, plots, 7000)).toEqual({ status: 'newer' });
		expect(data.get('main')).toEqual(newer);
		expect(data.has('backup')).toBe(false);
	});

	it('writes no backup for an empty store', async () => {
		const { store, data } = memoryStore();
		await loadGame(store, plots, 7000);
		expect(data.has('backup')).toBe(false);
	});
});

describe('saveGame', () => {
	it('writes the save file to the main key', async () => {
		const { store, data } = memoryStore();
		await saveGame(store, saved, 9500);
		expect(data.get('main')).toEqual({ version: 1, savedAt: 9500, state: saved });
	});

	it('gives the same state back from IndexedDB', async () => {
		const factory = new IDBFactory();
		const state = { ...saved, plots: { a: saved.plots.a, b: null } };
		await saveGame(createIndexedDbStore(factory), state, 9000);
		const game = await loadGame(createIndexedDbStore(factory), plots, 9000);
		expect(game).toEqual({ status: 'loaded', state });
	});
});
