import type { PlotDefinition } from '#lib/content/plots.ts';

export type PlotState = { cropId: string; plantedAt: number } | null;

export interface GameState {
	coins: number;
	plots: Record<string, PlotState>;
	inventory: Record<string, number>;
}

export function createInitialState(plots: PlotDefinition[]): GameState {
	return {
		coins: 0,
		plots: Object.fromEntries(plots.map((plot) => [plot.id, null])),
		inventory: {}
	};
}
