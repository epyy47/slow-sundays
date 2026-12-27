import type { PetDefinition } from '#lib/content/pets.ts';
import type { PetState } from './state.ts';

export const MAX_HAPPINESS = 100;

export interface PetStatus {
	happiness: number;
	happy: boolean;
	bondLevel: number;
	bondProgress: number;
}

function happinessAt(pet: PetState, definition: PetDefinition, gameTime: number): number {
	const elapsed = Math.max(0, gameTime - pet.happinessAt);
	const lost = (elapsed / definition.decayMs) * MAX_HAPPINESS;
	return Math.max(0, pet.happiness - lost);
}

function bondProgress(bond: number, bondLevel: number, bondLevels: number[]): number {
	if (bondLevel >= bondLevels.length) return 1;
	const from = bondLevels[bondLevel - 1] ?? 0;
	return (bond - from) / (bondLevels[bondLevel] - from);
}

export function petStatus(pet: PetState, definition: PetDefinition, gameTime: number): PetStatus {
	const happiness = happinessAt(pet, definition, gameTime);
	const bondLevel = definition.bondLevels.filter((threshold) => threshold <= pet.bond).length;
	return {
		happiness,
		happy: happiness >= definition.happyAt,
		bondLevel,
		bondProgress: bondProgress(pet.bond, bondLevel, definition.bondLevels)
	};
}

export function cooldownRemaining(pet: PetState, kind: string, gameTime: number): number {
	return Math.max(0, (pet.readyAt[kind] ?? 0) - gameTime);
}
