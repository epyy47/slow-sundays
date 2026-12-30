import type { PetDefinition } from '#lib/content/pets.ts';
import { advanceClock } from '#lib/core/clock.ts';
import { createInitialState, reconcileState, type GameState } from '#lib/core/state.ts';
import { readSaveFile, SAVE_VERSION, toSaveFile } from './file.ts';
import type { SaveStore } from './store.ts';

export type LoadedGame =
	{ status: 'empty' | 'loaded' | 'unreadable'; state: GameState } | { status: 'newer' };

function isOlder(raw: unknown): boolean {
	return (raw as { version: number }).version < SAVE_VERSION;
}

// A copy of the save from before a migration. The game goes on without it.
async function keepCopy(store: SaveStore, raw: unknown): Promise<void> {
	try {
		await store.write('backup', raw);
	} catch {
		return;
	}
}

export async function loadGame(
	store: SaveStore,
	pets: PetDefinition[],
	now: number
): Promise<LoadedGame> {
	const raw = await store.read('main');
	const result = readSaveFile(raw);
	if (result.status === 'loaded') {
		if (isOlder(raw)) await keepCopy(store, raw);
		const state = advanceClock(reconcileState(result.file.state, pets), now);
		return { status: 'loaded', state };
	}
	if (result.status === 'newer') return { status: 'newer' };
	if (result.status === 'unreadable') await store.write('backup', raw);
	return { status: result.status, state: createInitialState(pets, now) };
}

export function saveGame(store: SaveStore, state: GameState, now: number): Promise<void> {
	return store.write('main', toSaveFile(state, now));
}
