import { describe, expect, it } from 'vitest';
import { TIERS, lowerTier, higherTier, tierSettings } from './tiers.ts';

describe('tierSettings', () => {
	it('caps the pixel ratio per tier', () => {
		expect(TIERS.map((tier) => tierSettings[tier].maxPixelRatio)).toEqual([1, 1.5, 2]);
	});

	it('has no shadow map on low and one on the other tiers', () => {
		expect(TIERS.map((tier) => tierSettings[tier].shadowMapSize)).toEqual([0, 1024, 2048]);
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
