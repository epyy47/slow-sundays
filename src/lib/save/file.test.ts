import { describe, expect, it } from 'vitest';
import type { GameState } from '#lib/core/state.ts';
import { readSaveFile, toSaveFile } from './file.ts';
import type { Migration } from './migrations.ts';

const state: GameState = {
	clock: { gameTime: 500, lastSeen: 9000 },
	coins: 7,
	plots: { a: { cropId: 'fast', plantedAt: 100 }, b: null },
	inventory: { fast: 2 },
	pets: { cat: { happiness: 40, happinessAt: 300, bond: 12, readyAt: { stroke: 600 } } }
};

function badPet(overrides: Record<string, unknown>) {
	const pets = { cat: { ...state.pets.cat, ...overrides } };
	return { version: 2, savedAt: 1, state: { ...state, pets } };
}

describe('toSaveFile', () => {
	it('wraps the state with the version and the save time', () => {
		expect(toSaveFile(state, 9500)).toEqual({ version: 2, savedAt: 9500, state });
	});
});

describe('readSaveFile', () => {
	it('reports an empty save for no data', () => {
		expect(readSaveFile(undefined)).toEqual({ status: 'empty' });
	});

	it('loads a current save', () => {
		const file = toSaveFile(state, 9500);
		expect(readSaveFile(file)).toEqual({ status: 'loaded', file });
	});

	it.each([
		['a string', 'save'],
		['an array', []],
		['no version', { savedAt: 1, state }],
		['a version of zero', { version: 0, savedAt: 1, state }],
		['no save time', { version: 2, state }],
		['no state', { version: 2, savedAt: 1 }],
		[
			'a bad clock',
			{ version: 2, savedAt: 1, state: { ...state, clock: { gameTime: 'x', lastSeen: 0 } } }
		],
		['bad coins', { version: 2, savedAt: 1, state: { ...state, coins: Number.NaN } }],
		['a bad plot', { version: 2, savedAt: 1, state: { ...state, plots: { a: { cropId: 1 } } } }],
		['a bad inventory', { version: 2, savedAt: 1, state: { ...state, inventory: { fast: '2' } } }],
		['no pets', { version: 2, savedAt: 1, state: { ...state, pets: undefined } }],
		['a list of pets', { version: 2, savedAt: 1, state: { ...state, pets: [] } }],
		[
			'a pet that is not a record',
			{ version: 2, savedAt: 1, state: { ...state, pets: { cat: 5 } } }
		],
		['a bad pet happiness', badPet({ happiness: Number.NaN })],
		['a bad pet happiness time', badPet({ happinessAt: '300' })],
		['a bad pet bond', badPet({ bond: undefined })],
		['no pet cooldowns', badPet({ readyAt: undefined })],
		['a list of pet cooldowns', badPet({ readyAt: [] })],
		['a bad pet cooldown', badPet({ readyAt: { stroke: '600' } })]
	])('reports an unreadable save for %s', (_label, raw) => {
		expect(readSaveFile(raw)).toEqual({ status: 'unreadable' });
	});

	it('reports a newer save for a version above the current one', () => {
		expect(readSaveFile({ version: 3, savedAt: 1, state })).toEqual({ status: 'newer' });
	});

	it('reports a newer save without a check of its shape', () => {
		expect(readSaveFile({ version: 3, future: true })).toEqual({ status: 'newer' });
	});
});

describe('readSaveFile from version 1', () => {
	const withoutPets = {
		clock: state.clock,
		coins: state.coins,
		plots: state.plots,
		inventory: state.inventory
	};

	it('adds the empty pets and keeps the coins, the plots and the inventory', () => {
		const raw = { version: 1, savedAt: 9000, state: withoutPets };
		expect(readSaveFile(raw)).toEqual({
			status: 'loaded',
			file: { version: 2, savedAt: 9000, state: { ...withoutPets, pets: {} } }
		});
	});
});

describe('readSaveFile with migrations', () => {
	const renameMoney: Migration = (data) => {
		const { money, ...rest } = data.state as Record<string, unknown>;
		return { ...data, state: { ...rest, coins: money } };
	};
	const addClock: Migration = (data) => ({
		...data,
		state: { ...(data.state as object), clock: { gameTime: 0, lastSeen: data.savedAt } }
	});
	const testMigrations = [renameMoney, addClock];
	const old = { plots: state.plots, inventory: state.inventory, pets: state.pets };

	it('runs each migration in order from the saved version', () => {
		const raw = { version: 1, savedAt: 9000, state: { ...old, money: 7 } };
		expect(readSaveFile(raw, testMigrations)).toEqual({
			status: 'loaded',
			file: {
				version: 3,
				savedAt: 9000,
				state: { ...state, clock: { gameTime: 0, lastSeen: 9000 } }
			}
		});
	});

	it('runs only the migrations after the saved version', () => {
		const raw = { version: 2, savedAt: 9000, state: { ...old, coins: 7 } };
		expect(readSaveFile(raw, testMigrations)).toMatchObject({
			status: 'loaded',
			file: { version: 3, state: { coins: 7 } }
		});
	});

	it('leaves a save at the current version as it is', () => {
		const raw = { version: 3, savedAt: 9000, state };
		expect(readSaveFile(raw, testMigrations)).toEqual({ status: 'loaded', file: raw });
	});

	it('reports an unreadable save when a migration throws', () => {
		const raw = { version: 1, savedAt: 9000, state: null };
		expect(readSaveFile(raw, testMigrations)).toEqual({ status: 'unreadable' });
	});
});
