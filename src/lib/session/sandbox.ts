import type { CropDefinition } from '#lib/content/crops.ts';
import { createInitialState, type GameState, type World } from '#lib/core/state.ts';

export function createSandboxState(world: World, crops: CropDefinition[], now: number): GameState {
	const state = createInitialState(world, now);
	const gameTime = Math.max(...crops.map((crop) => crop.growMs));
	return {
		...state,
		clock: { gameTime, lastSeen: now },
		plots: Object.fromEntries(
			world.plots.map((plot, index) => [
				plot.id,
				{ cropId: crops[index % crops.length].id, plantedAt: 0 }
			])
		)
	};
}
