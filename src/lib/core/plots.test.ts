import { describe, expect, it } from 'vitest';
import { plotStatus } from './plots.ts';

const crop = { id: 'fast', growMs: 1000, sellPrice: 3 };
const planted = { cropId: 'fast', plantedAt: 500 };

describe('plotStatus', () => {
	it('reports an empty plot', () => {
		expect(plotStatus(null, crop, 500)).toEqual({ status: 'empty', remainingMs: 0 });
	});

	it('reports a growing plot with the time left', () => {
		expect(plotStatus(planted, crop, 1499)).toEqual({ status: 'growing', remainingMs: 1 });
	});

	it('reports a ready plot at exactly the grow time', () => {
		expect(plotStatus(planted, crop, 1500)).toEqual({ status: 'ready', remainingMs: 0 });
	});

	it('reports a ready plot after the grow time', () => {
		expect(plotStatus(planted, crop, 9000)).toEqual({ status: 'ready', remainingMs: 0 });
	});
});
