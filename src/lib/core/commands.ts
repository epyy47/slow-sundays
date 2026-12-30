import type { ItemDefinition } from '#lib/content/items.ts';
import type { PetDefinition } from '#lib/content/pets.ts';
import type { RewardDefinition } from '#lib/content/room.ts';
import { advanceClock } from './clock.ts';
import { cooldownRemaining, MAX_HAPPINESS, petStatus } from './pets.ts';
import type { GameState, PetState } from './state.ts';

export interface Content {
	items: ItemDefinition[];
	pets: PetDefinition[];
	furniture: RewardDefinition[];
}

export type Command =
	| { type: 'give'; petId: string; itemId: string }
	| { type: 'stroke'; petId: string }
	| { type: 'use'; petId: string; furnitureId: string };

export type RejectReason =
	'not-enough-stock' | 'unknown-item' | 'unknown-pet' | 'unknown-furniture' | 'on-cooldown';

export type CommandResult =
	{ ok: true; state: GameState } | { ok: false; reason: RejectReason; state: GameState };

function accept(state: GameState): CommandResult {
	return { ok: true, state };
}

function reject(state: GameState, reason: RejectReason): CommandResult {
	return { ok: false, reason, state };
}

function findItem(content: Content, itemId: string): ItemDefinition | undefined {
	return content.items.find((item) => item.id === itemId);
}

function findPet(state: GameState, content: Content, petId: string): PetDefinition | undefined {
	if (!Object.hasOwn(state.pets, petId)) return undefined;
	return content.pets.find((pet) => pet.id === petId);
}

interface Interaction {
	kind: string;
	bond: number;
	happiness: number;
	cooldownMs: number;
}

function interact(
	state: GameState,
	definition: PetDefinition,
	interaction: Interaction
): CommandResult {
	const pet = state.pets[definition.id];
	const { gameTime } = state.clock;
	if (cooldownRemaining(pet, interaction.kind, gameTime) > 0) return reject(state, 'on-cooldown');
	const status = petStatus(pet, definition, gameTime);
	const multiplier = status.happy ? definition.happyBondMultiplier : 1;
	const next: PetState = {
		happiness: Math.min(MAX_HAPPINESS, status.happiness + interaction.happiness),
		happinessAt: gameTime,
		bond: pet.bond + interaction.bond * multiplier,
		readyAt: { ...pet.readyAt, [interaction.kind]: gameTime + interaction.cooldownMs }
	};
	return accept({ ...state, pets: { ...state.pets, [definition.id]: next } });
}

function give(state: GameState, petId: string, itemId: string, content: Content): CommandResult {
	const definition = findPet(state, content, petId);
	if (!definition) return reject(state, 'unknown-pet');
	const item = findItem(content, itemId);
	if (!item) return reject(state, 'unknown-item');
	const stock = state.inventory[item.id] ?? 0;
	if (stock < 1) return reject(state, 'not-enough-stock');
	const result = interact(state, definition, item);
	if (!result.ok || !item.consumable) return result;
	return accept({
		...result.state,
		inventory: { ...result.state.inventory, [item.id]: stock - 1 }
	});
}

function stroke(state: GameState, petId: string, content: Content): CommandResult {
	const definition = findPet(state, content, petId);
	if (!definition) return reject(state, 'unknown-pet');
	return interact(state, definition, { kind: 'stroke', ...definition.stroke });
}

function use(
	state: GameState,
	petId: string,
	furnitureId: string,
	content: Content
): CommandResult {
	const definition = findPet(state, content, petId);
	if (!definition) return reject(state, 'unknown-pet');
	const piece = content.furniture.find((entry) => entry.id === furnitureId);
	if (!piece) return reject(state, 'unknown-furniture');
	return interact(state, definition, piece);
}

export function applyCommand(
	state: GameState,
	command: Command,
	now: number,
	content: Content
): CommandResult {
	const current = advanceClock(state, now);
	switch (command.type) {
		case 'give':
			return give(current, command.petId, command.itemId, content);
		case 'stroke':
			return stroke(current, command.petId, content);
		case 'use':
			return use(current, command.petId, command.furnitureId, content);
	}
}
