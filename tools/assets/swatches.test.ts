import { describe, expect, it } from 'vitest';
import { swatchUv, validateSwatches } from './swatches.ts';

const table = {
	crop: { Green: [0.5, 0.3] },
	'crop-radish': { DarkRed: [0.9, 0.5], Green: [0.6, 0.4] }
} satisfies Record<string, Record<string, [number, number]>>;

describe('validateSwatches', () => {
	it('accepts a table of uv pairs inside the atlas', () => {
		expect(validateSwatches(table)).toEqual(table);
	});

	it('rejects a uv outside the atlas', () => {
		expect(() => validateSwatches({ crop: { Green: [1.2, 0.3] } })).toThrow(/crop.*Green/);
	});

	it('rejects a value that is not a uv pair', () => {
		expect(() => validateSwatches({ crop: { Green: '#00ff00' } })).toThrow(/crop.*Green/);
	});
});

describe('swatchUv', () => {
	it('uses the longest family that starts the model id', () => {
		expect(swatchUv(table, 'crop-radish-ripe', 'Green')).toEqual([0.6, 0.4]);
		expect(swatchUv(table, 'crop-carrot-1', 'Green')).toEqual([0.5, 0.3]);
	});

	it('fails when no family matches the model id', () => {
		expect(() => swatchUv(table, 'grass-1', 'Green')).toThrow(/grass-1/);
	});

	it('fails when the family has no swatch for the material', () => {
		expect(() => swatchUv(table, 'crop-carrot-1', 'DarkRed')).toThrow(/crop-carrot-1.*DarkRed/);
	});
});
