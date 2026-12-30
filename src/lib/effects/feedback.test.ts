import { describe, expect, it } from 'vitest';
import { items } from '#lib/content/items.ts';
import { effectFor } from './feedback.ts';

describe('effectFor', () => {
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

	it('maps the bowl to the feed effect and other furniture to the toy effect', () => {
		expect(effectFor({ type: 'use', petId: 'cat', furnitureId: 'bowl' }, items)).toBe('feed');
		expect(effectFor({ type: 'use', petId: 'cat', furnitureId: 'sofa' }, items)).toBe('toy');
	});

	it('has no effect for an unknown item', () => {
		expect(effectFor({ type: 'give', petId: 'cat', itemId: 'missing' }, items)).toBeNull();
	});
});
