import type { CropDefinition } from '#lib/content/crops.ts';
import type { PlotState } from './state.ts';

export interface PlotStatus {
	status: 'empty' | 'growing' | 'ready';
	remainingMs: number;
	progress: number;
}

export function plotStatus(plot: PlotState, crop: CropDefinition, gameTime: number): PlotStatus {
	if (plot === null) return { status: 'empty', remainingMs: 0, progress: 0 };
	const elapsed = gameTime - plot.plantedAt;
	const remainingMs = Math.max(0, crop.growMs - elapsed);
	const progress = Math.min(1, Math.max(0, elapsed / crop.growMs));
	return { status: remainingMs > 0 ? 'growing' : 'ready', remainingMs, progress };
}
