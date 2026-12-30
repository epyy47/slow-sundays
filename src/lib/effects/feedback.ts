import type { ItemDefinition } from '#lib/content/items.ts';
import type { Command } from '#lib/core/commands.ts';
import type { EffectId } from './recipes.ts';

export function effectFor(command: Command, items: readonly ItemDefinition[]): EffectId | null {
	switch (command.type) {
		case 'stroke':
			return 'stroke';
		case 'give': {
			const item = items.find((candidate) => candidate.id === command.itemId);
			if (item === undefined) return null;
			return item.kind === 'toy' ? 'toy' : 'feed';
		}
		case 'use':
			return command.furnitureId === 'bowl' ? 'feed' : 'toy';
	}
}
