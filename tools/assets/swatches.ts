// --- Types ---

export type Uv = [number, number];

export type SwatchTable = Record<string, Record<string, Uv>>;

// --- Validation ---

function isUv(value: unknown): value is Uv {
	return (
		Array.isArray(value) &&
		value.length === 2 &&
		value.every((part) => typeof part === 'number' && part >= 0 && part <= 1)
	);
}

export function validateSwatches(value: unknown): SwatchTable {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) {
		throw new Error('swatches must be an object of families');
	}
	for (const [family, materials] of Object.entries(value as Record<string, unknown>)) {
		if (typeof materials !== 'object' || materials === null || Array.isArray(materials)) {
			throw new Error(`swatches: family ${family} must be an object of materials`);
		}
		for (const [material, uv] of Object.entries(materials as Record<string, unknown>)) {
			if (!isUv(uv)) {
				throw new Error(`swatches: ${family} ${material} must be a uv pair from 0 to 1`);
			}
		}
	}
	return value as SwatchTable;
}

// --- Lookup ---

export function swatchUv(table: SwatchTable, id: string, material: string): Uv {
	const family = Object.keys(table)
		.filter((name) => id.startsWith(name))
		.sort((a, b) => b.length - a.length)[0];
	if (family === undefined) throw new Error(`swatches: no family matches model ${id}`);
	const uv = table[family][material];
	if (uv === undefined) throw new Error(`swatches: model ${id} has no swatch for ${material}`);
	return uv;
}
