export type ItemKind = 'food' | 'treat' | 'toy';

export interface ItemDefinition {
	id: string;
	kind: ItemKind;
	price: number;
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
		price: 10,
		bond: 5,
		happiness: 30,
		cooldownMs: 20 * MINUTE,
		consumable: true
	},
	{
		id: 'fish-treat',
		kind: 'treat',
		price: 30,
		bond: 10,
		happiness: 100,
		cooldownMs: 60 * MINUTE,
		consumable: true
	},
	{
		id: 'yarn-ball',
		kind: 'toy',
		price: 60,
		bond: 8,
		happiness: 25,
		cooldownMs: 10 * MINUTE,
		consumable: false
	}
];
