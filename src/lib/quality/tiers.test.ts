import { describe, expect, it } from 'vitest';
import { TIERS, lowerTier, higherTier, tierSettings } from './tiers.ts';

describe('tierSettings', () => {
	it('keeps every tier equally sharp', () => {
		for (const tier of TIERS) {
			expect(tierSettings[tier]).toMatchObject({ maxPixelRatio: 3, shadowMapSize: 4096 });
		}
	});

	it('sets the ambient effects density per tier', () => {
		expect(TIERS.map((tier) => tierSettings[tier].effectsDensity)).toEqual([0, 0.5, 1]);
	});
});

describe('lowerTier and higherTier', () => {
	it('step one tier at a time', () => {
		expect(lowerTier('high')).toBe('medium');
		expect(lowerTier('medium')).toBe('low');
		expect(higherTier('low')).toBe('medium');
		expect(higherTier('medium')).toBe('high');
	});

	it('return null at the ends', () => {
		expect(lowerTier('low')).toBeNull();
		expect(higherTier('high')).toBeNull();
	});
});
