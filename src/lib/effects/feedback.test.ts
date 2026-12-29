import { describe, expect, it } from 'vitest';
import { items } from '#lib/content/items.ts';
import { effectFor, ripened } from './feedback.ts';

describe('effectFor', () => {
	it('maps the farm commands to their effects', () => {
		expect(effectFor({ type: 'plant', plotId: 'plot-1', cropId: 'radish' }, items)).toBe('plant');
		expect(effectFor({ type: 'harvest', plotId: 'plot-1' }, items)).toBe('harvest');
		expect(effectFor({ type: 'sell', cropId: 'radish', quantity: 1 }, items)).toBe('sell');
	});

	it('maps a stroke to the hearts', () => {
		expect(effectFor({ type: 'stroke', petId: 'cat' }, items)).toBe('stroke');
	});

	it('maps a gift of food or a treat to the feed effect', () => {
		expect(effectFor({ type: 'give', petId: 'cat', itemId: 'kibble' }, items)).toBe('feed');
		expect(effectFor({ type: 'give', petId: 'cat', itemId: 'fish-treat' }, items)).toBe('feed');
	});

	it('maps a gift of a toy to the toy effect', () => {
		expect(effectFor({ type: 'give', petId: 'cat', itemId: 'yarn-ball' }, items)).toBe('toy');
	});

	it('has no effect for a purchase or an unknown item', () => {
		expect(effectFor({ type: 'buy', itemId: 'kibble', quantity: 1 }, items)).toBeNull();
		expect(effectFor({ type: 'give', petId: 'cat', itemId: 'missing' }, items)).toBeNull();
	});
});

describe('ripened', () => {
	it('reports a plot that goes from growing to ready', () => {
		expect(ripened({ a: 'growing', b: 'growing' }, { a: 'ready', b: 'growing' })).toEqual(['a']);
	});

	it('reports a plot once, not on each later reading', () => {
		expect(ripened({ a: 'ready' }, { a: 'ready' })).toEqual([]);
	});

	it('reports nothing for the first reading', () => {
		expect(ripened(null, { a: 'ready', b: 'growing' })).toEqual([]);
	});

	it('ignores a plot that is ready with no growing reading before it', () => {
		expect(ripened({ a: 'empty' }, { a: 'ready' })).toEqual([]);
		expect(ripened({}, { a: 'ready' })).toEqual([]);
	});

	it('ignores a harvest and a new plant', () => {
		expect(ripened({ a: 'ready', b: 'empty' }, { a: 'empty', b: 'growing' })).toEqual([]);
	});
});
