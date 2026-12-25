import type { PlotDefinition } from '#lib/content/plots.ts';
import { advanceClock } from '#lib/core/clock.ts';
import { createInitialState, reconcileState, type GameState } from '#lib/core/state.ts';
import { readSaveFile, toSaveFile } from './file.ts';
import type { SaveStore } from './store.ts';

export type LoadedGame =
	{ status: 'empty' | 'loaded' | 'unreadable'; state: GameState } | { status: 'newer' };

export async function loadGame(
	store: SaveStore,
	plots: PlotDefinition[],
	now: number
): Promise<LoadedGame> {
	const raw = await store.read('main');
	const result = readSaveFile(raw);
	if (result.status === 'loaded') {
		const state = advanceClock(reconcileState(result.file.state, plots), now);
		return { status: 'loaded', state };
	}
	if (result.status === 'newer') return { status: 'newer' };
	if (result.status === 'unreadable') await store.write('backup', raw);
	return { status: result.status, state: createInitialState(plots, now) };
}

export function saveGame(store: SaveStore, state: GameState, now: number): Promise<void> {
	return store.write('main', toSaveFile(state, now));
}
