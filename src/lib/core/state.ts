import type { PetDefinition } from '#lib/content/pets.ts';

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
	inventory: Record<string, number>;
	pets: Record<string, PetState>;
}

function newPets(pets: PetDefinition[]): Record<string, PetState> {
	return Object.fromEntries(
		pets.map((pet) => [pet.id, { happiness: 0, happinessAt: 0, bond: 0, readyAt: {} }])
	);
}

export function createInitialState(pets: PetDefinition[], now: number): GameState {
	return {
		clock: { gameTime: 0, lastSeen: now },
		inventory: {},
		pets: newPets(pets)
	};
}

export function reconcileState(state: GameState, pets: PetDefinition[]): GameState {
	return { ...state, pets: { ...newPets(pets), ...state.pets } };
}
