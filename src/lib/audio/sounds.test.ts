import { describe, expect, it } from 'vitest';
import { soundFor } from './sounds.ts';

describe('soundFor', () => {
	it('maps an accepted gift to its sound', () => {
		expect(soundFor('give', true)).toBe('gift');
	});

	it('leaves strokes and furniture to the scene', () => {
		expect(soundFor('stroke', true)).toBeNull();
		expect(soundFor('use', true)).toBeNull();
	});

	it('plays nothing for a rejected command', () => {
		expect(soundFor('give', false)).toBeNull();
	});

	it('plays nothing for an unknown command', () => {
		expect(soundFor('dance', true)).toBeNull();
	});
});
