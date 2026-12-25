import type { CropDefinition } from '#lib/content/crops.ts';
import { plotStatus } from './plots.ts';
import type { GameState } from './state.ts';

export interface Content {
	crops: CropDefinition[];
}

export type Command =
	| { type: 'plant'; plotId: string; cropId: string }
	| { type: 'harvest'; plotId: string }
	| { type: 'sell'; cropId: string; quantity: number };

export type RejectReason =
	| 'unknown-plot'
	| 'unknown-crop'
	| 'plot-occupied'
	| 'plot-empty'
	| 'not-ready'
	| 'invalid-quantity'
	| 'not-enough-stock';

export type CommandResult = { ok: true; state: GameState } | { ok: false; reason: RejectReason };

function accept(state: GameState): CommandResult {
	return { ok: true, state };
}

function reject(reason: RejectReason): CommandResult {
	return { ok: false, reason };
}

function findCrop(content: Content, cropId: string): CropDefinition | undefined {
	return content.crops.find((crop) => crop.id === cropId);
}

function plant(
	state: GameState,
	plotId: string,
	cropId: string,
	now: number,
	content: Content
): CommandResult {
	if (!Object.hasOwn(state.plots, plotId)) return reject('unknown-plot');
	if (!findCrop(content, cropId)) return reject('unknown-crop');
	if (state.plots[plotId] !== null) return reject('plot-occupied');
	return accept({
		...state,
		plots: { ...state.plots, [plotId]: { cropId, plantedAt: now } }
	});
}

function harvest(state: GameState, plotId: string, now: number, content: Content): CommandResult {
	if (!Object.hasOwn(state.plots, plotId)) return reject('unknown-plot');
	const plot = state.plots[plotId];
	if (plot === null) return reject('plot-empty');
	const crop = findCrop(content, plot.cropId);
	if (!crop) return reject('unknown-crop');
	if (plotStatus(plot, crop, now).status !== 'ready') return reject('not-ready');
	return accept({
		...state,
		plots: { ...state.plots, [plotId]: null },
		inventory: { ...state.inventory, [crop.id]: (state.inventory[crop.id] ?? 0) + 1 }
	});
}

function sell(state: GameState, cropId: string, quantity: number, content: Content): CommandResult {
	const crop = findCrop(content, cropId);
	if (!crop) return reject('unknown-crop');
	if (!Number.isInteger(quantity) || quantity <= 0) return reject('invalid-quantity');
	const stock = state.inventory[crop.id] ?? 0;
	if (quantity > stock) return reject('not-enough-stock');
	return accept({
		...state,
		coins: state.coins + crop.sellPrice * quantity,
		inventory: { ...state.inventory, [crop.id]: stock - quantity }
	});
}

export function applyCommand(
	state: GameState,
	command: Command,
	now: number,
	content: Content
): CommandResult {
	switch (command.type) {
		case 'plant':
			return plant(state, command.plotId, command.cropId, now, content);
		case 'harvest':
			return harvest(state, command.plotId, now, content);
		case 'sell':
			return sell(state, command.cropId, command.quantity, content);
	}
}
