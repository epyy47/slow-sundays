import type { PlotDefinition } from '#lib/content/plots.ts';

export type PlotState = { cropId: string; plantedAt: number } | null;

export interface ClockState {
	gameTime: number;
	lastSeen: number;
}

export interface GameState {
	clock: ClockState;
	coins: number;
	plots: Record<string, PlotState>;
	inventory: Record<string, number>;
}

function emptyPlots(plots: PlotDefinition[]): Record<string, PlotState> {
	return Object.fromEntries(plots.map((plot) => [plot.id, null]));
}

export function createInitialState(plots: PlotDefinition[], now: number): GameState {
	return {
		clock: { gameTime: 0, lastSeen: now },
		coins: 0,
		plots: emptyPlots(plots),
		inventory: {}
	};
}

export function reconcileState(state: GameState, plots: PlotDefinition[]): GameState {
	return { ...state, plots: { ...emptyPlots(plots), ...state.plots } };
}
