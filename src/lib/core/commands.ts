import type { CropDefinition } from '#lib/content/crops.ts';
import type { ItemDefinition } from '#lib/content/items.ts';
import type { PetDefinition } from '#lib/content/pets.ts';
import type { FurnitureDefinition } from '#lib/content/room.ts';
import { advanceClock } from './clock.ts';
import { cooldownRemaining, MAX_HAPPINESS, petStatus } from './pets.ts';
import { plotStatus } from './plots.ts';
import type { GameState, PetState } from './state.ts';

export interface Content {
	crops: CropDefinition[];
	items: ItemDefinition[];
	pets: PetDefinition[];
	furniture: FurnitureDefinition[];
}

export type Command =
	| { type: 'plant'; plotId: string; cropId: string }
	| { type: 'harvest'; plotId: string }
	| { type: 'sell'; cropId: string; quantity: number }
	| { type: 'buy'; itemId: string; quantity: number }
	| { type: 'give'; petId: string; itemId: string }
	| { type: 'stroke'; petId: string }
	| { type: 'use'; petId: string; furnitureId: string };

export type RejectReason =
	| 'unknown-plot'
	| 'unknown-crop'
	| 'plot-occupied'
	| 'plot-empty'
	| 'not-ready'
	| 'invalid-quantity'
	| 'not-enough-stock'
	| 'unknown-item'
	| 'already-owned'
	| 'not-enough-coins'
	| 'unknown-pet'
	| 'unknown-furniture'
	| 'on-cooldown';

export type CommandResult =
	{ ok: true; state: GameState } | { ok: false; reason: RejectReason; state: GameState };

function accept(state: GameState): CommandResult {
	return { ok: true, state };
}

function reject(state: GameState, reason: RejectReason): CommandResult {
	return { ok: false, reason, state };
}

function findCrop(content: Content, cropId: string): CropDefinition | undefined {
	return content.crops.find((crop) => crop.id === cropId);
}

function findItem(content: Content, itemId: string): ItemDefinition | undefined {
	return content.items.find((item) => item.id === itemId);
}

function findPet(state: GameState, content: Content, petId: string): PetDefinition | undefined {
	if (!Object.hasOwn(state.pets, petId)) return undefined;
	return content.pets.find((pet) => pet.id === petId);
}

function isPositiveInteger(value: number): boolean {
	return Number.isInteger(value) && value > 0;
}

function plant(state: GameState, plotId: string, cropId: string, content: Content): CommandResult {
	if (!Object.hasOwn(state.plots, plotId)) return reject(state, 'unknown-plot');
	if (!findCrop(content, cropId)) return reject(state, 'unknown-crop');
	if (state.plots[plotId] !== null) return reject(state, 'plot-occupied');
	return accept({
		...state,
		plots: { ...state.plots, [plotId]: { cropId, plantedAt: state.clock.gameTime } }
	});
}

function harvest(state: GameState, plotId: string, content: Content): CommandResult {
	if (!Object.hasOwn(state.plots, plotId)) return reject(state, 'unknown-plot');
	const plot = state.plots[plotId];
	if (plot === null) return reject(state, 'plot-empty');
	const crop = findCrop(content, plot.cropId);
	if (!crop) return reject(state, 'unknown-crop');
	if (plotStatus(plot, crop, state.clock.gameTime).status !== 'ready')
		return reject(state, 'not-ready');
	return accept({
		...state,
		plots: { ...state.plots, [plotId]: null },
		inventory: { ...state.inventory, [crop.id]: (state.inventory[crop.id] ?? 0) + 1 }
	});
}

function sell(state: GameState, cropId: string, quantity: number, content: Content): CommandResult {
	const crop = findCrop(content, cropId);
	if (!crop) return reject(state, 'unknown-crop');
	if (!isPositiveInteger(quantity)) return reject(state, 'invalid-quantity');
	const stock = state.inventory[crop.id] ?? 0;
	if (quantity > stock) return reject(state, 'not-enough-stock');
	return accept({
		...state,
		coins: state.coins + crop.sellPrice * quantity,
		inventory: { ...state.inventory, [crop.id]: stock - quantity }
	});
}

function buy(state: GameState, itemId: string, quantity: number, content: Content): CommandResult {
	const item = findItem(content, itemId);
	if (!item) return reject(state, 'unknown-item');
	if (!isPositiveInteger(quantity)) return reject(state, 'invalid-quantity');
	if (!item.consumable && quantity !== 1) return reject(state, 'invalid-quantity');
	const stock = state.inventory[item.id] ?? 0;
	if (!item.consumable && stock >= 1) return reject(state, 'already-owned');
	const cost = item.price * quantity;
	if (cost > state.coins) return reject(state, 'not-enough-coins');
	return accept({
		...state,
		coins: state.coins - cost,
		inventory: { ...state.inventory, [item.id]: stock + quantity }
	});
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
		case 'plant':
			return plant(current, command.plotId, command.cropId, content);
		case 'harvest':
			return harvest(current, command.plotId, content);
		case 'sell':
			return sell(current, command.cropId, command.quantity, content);
		case 'buy':
			return buy(current, command.itemId, command.quantity, content);
		case 'give':
			return give(current, command.petId, command.itemId, content);
		case 'stroke':
			return stroke(current, command.petId, content);
		case 'use':
			return use(current, command.petId, command.furnitureId, content);
	}
}
