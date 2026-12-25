import type { CropDefinition } from '#lib/content/crops.ts';

export interface StockRow {
	cropId: string;
	quantity: number;
	value: number;
}

export function stockRows(inventory: Record<string, number>, crops: CropDefinition[]): StockRow[] {
	return crops.flatMap((crop) => {
		const quantity = inventory[crop.id] ?? 0;
		return quantity > 0 ? [{ cropId: crop.id, quantity, value: quantity * crop.sellPrice }] : [];
	});
}
