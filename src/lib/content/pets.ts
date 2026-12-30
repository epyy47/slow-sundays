export interface PetDefinition {
	id: string;
	coat: 'ginger' | 'tabby';
	homeTile: { column: number; row: number };
	stroke: { bond: number; happiness: number; cooldownMs: number };
	bondLevels: number[];
	decayMs: number;
	happyAt: number;
	happyBondMultiplier: number;
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

export const pets: PetDefinition[] = [
	{
		id: 'cat',
		coat: 'tabby',
		homeTile: { column: 6, row: 8 },
		stroke: { bond: 2, happiness: 10, cooldownMs: 1 * MINUTE },
		bondLevels: [0, 20, 60, 140, 300],
		decayMs: 8 * HOUR,
		happyAt: 50,
		happyBondMultiplier: 2
	}
];
