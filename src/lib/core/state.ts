import type { PetDefinition } from '#lib/content/pets.ts';
import type { PlotDefinition } from '#lib/content/plots.ts';

export type PlotState = { cropId: string; plantedAt: number } | null;

export interface PetState {
	happiness: number;
	happinessAt: number;
	bond: number;
	readyAt: Record<string, number>;
}

export interface ClockState {
	gameTime: number;
	lastSeen: number;
}

export interface GameState {
	clock: ClockState;
	coins: number;
	plots: Record<string, PlotState>;
	inventory: Record<string, number>;
	pets: Record<string, PetState>;
}

export interface World {
	plots: PlotDefinition[];
	pets: PetDefinition[];
}

function emptyPlots(plots: PlotDefinition[]): Record<string, PlotState> {
	return Object.fromEntries(plots.map((plot) => [plot.id, null]));
}

function newPets(pets: PetDefinition[]): Record<string, PetState> {
	return Object.fromEntries(
		pets.map((pet) => [pet.id, { happiness: 0, happinessAt: 0, bond: 0, readyAt: {} }])
	);
}

export function createInitialState(world: World, now: number): GameState {
	return {
		clock: { gameTime: 0, lastSeen: now },
		coins: 0,
		plots: emptyPlots(world.plots),
		inventory: {},
		pets: newPets(world.pets)
	};
}

export function reconcileState(state: GameState, world: World): GameState {
	return {
		...state,
		plots: { ...emptyPlots(world.plots), ...state.plots },
		pets: { ...newPets(world.pets), ...state.pets }
	};
}
