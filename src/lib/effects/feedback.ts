import type { ItemDefinition } from '#lib/content/items.ts';
import type { Command } from '#lib/core/commands.ts';
import type { EffectId } from './recipes.ts';

export type PlotReading = 'empty' | 'growing' | 'ready';

export function effectFor(command: Command, items: readonly ItemDefinition[]): EffectId | null {
	switch (command.type) {
		case 'plant':
		case 'harvest':
		case 'sell':
		case 'stroke':
			return command.type;
		case 'give': {
			const item = items.find((candidate) => candidate.id === command.itemId);
			if (item === undefined) return null;
			return item.kind === 'toy' ? 'toy' : 'feed';
		}
		case 'use':
			return command.furnitureId === 'bowl' ? 'feed' : 'toy';
		default:
			return null;
	}
}

export function ripened(
	before: Readonly<Record<string, PlotReading>> | null,
	after: Readonly<Record<string, PlotReading>>
): string[] {
	if (before === null) return [];
	return Object.keys(after).filter((id) => after[id] === 'ready' && before[id] === 'growing');
}
