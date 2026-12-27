import { describe, expect, it } from 'vitest';
import { crops } from './crops.ts';
import { items } from './items.ts';

describe('inventory ids', () => {
	it('are unique across crops and items', () => {
		const ids = [...crops, ...items].map((entry) => entry.id);
		expect(new Set(ids).size).toBe(ids.length);
	});
});
