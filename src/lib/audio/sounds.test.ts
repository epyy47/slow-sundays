import { describe, expect, it } from 'vitest';
import { soundFor } from './sounds.ts';

describe('soundFor', () => {
	it('maps each accepted command to its sound', () => {
		expect(soundFor('plant', true)).toBe('plant');
		expect(soundFor('harvest', true)).toBe('harvest');
		expect(soundFor('sell', true)).toBe('sell');
	});

	it('plays nothing for a rejected command', () => {
		expect(soundFor('plant', false)).toBeNull();
	});

	it('plays nothing for an unknown command', () => {
		expect(soundFor('dance', true)).toBeNull();
	});
});
