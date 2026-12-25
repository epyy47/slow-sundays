import type { CropDefinition } from '#lib/content/crops.ts';
import type { PlotState } from './state.ts';

export interface PlotStatus {
	status: 'empty' | 'growing' | 'ready';
	remainingMs: number;
}

export function plotStatus(plot: PlotState, crop: CropDefinition, gameTime: number): PlotStatus {
	if (plot === null) return { status: 'empty', remainingMs: 0 };
	const remainingMs = Math.max(0, plot.plantedAt + crop.growMs - gameTime);
	return { status: remainingMs > 0 ? 'growing' : 'ready', remainingMs };
}
