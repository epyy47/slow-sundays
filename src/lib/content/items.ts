export type ItemKind = 'food' | 'treat' | 'toy';

export interface ItemDefinition {
	id: string;
	kind: ItemKind;
	bond: number;
	happiness: number;
	cooldownMs: number;
	consumable: boolean;
}

const MINUTE = 60_000;

export const items: ItemDefinition[] = [
	{
		id: 'kibble',
		kind: 'food',
		bond: 5,
		happiness: 30,
		cooldownMs: 20 * MINUTE,
		consumable: true
	},
	{
		id: 'fish-treat',
		kind: 'treat',
		bond: 10,
		happiness: 100,
		cooldownMs: 60 * MINUTE,
		consumable: true
	},
	{
		id: 'yarn-ball',
		kind: 'toy',
		bond: 8,
		happiness: 25,
		cooldownMs: 10 * MINUTE,
		consumable: false
	}
];
