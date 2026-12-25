export interface CropDefinition {
	id: string;
	growMs: number;
	sellPrice: number;
}

const MINUTE = 60_000;

export const crops: CropDefinition[] = [
	{ id: 'radish', growMs: 1 * MINUTE, sellPrice: 3 },
	{ id: 'carrot', growMs: 5 * MINUTE, sellPrice: 10 },
	{ id: 'pumpkin', growMs: 30 * MINUTE, sellPrice: 40 }
];
