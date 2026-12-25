import { describe, expect, it } from 'vitest';
import { stockRows } from './inventory.ts';

const crops = [
	{ id: 'fast', growMs: 1000, sellPrice: 3 },
	{ id: 'slow', growMs: 5000, sellPrice: 10 }
];

describe('stockRows', () => {
	it('returns no rows for an empty inventory', () => {
		expect(stockRows({}, crops)).toEqual([]);
	});

	it('returns the quantity and total value of each crop in stock, in crop order', () => {
		expect(stockRows({ slow: 2, fast: 4 }, crops)).toEqual([
			{ cropId: 'fast', quantity: 4, value: 12 },
			{ cropId: 'slow', quantity: 2, value: 20 }
		]);
	});

	it('leaves out crops with no stock and unknown crops', () => {
		expect(stockRows({ fast: 0, slow: 1, gone: 5 }, crops)).toEqual([
			{ cropId: 'slow', quantity: 1, value: 10 }
		]);
	});
});
