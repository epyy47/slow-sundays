import { describe, expect, it } from 'vitest';
import { soundFor } from './sounds.ts';

describe('soundFor', () => {
	it('maps each accepted command to its sound', () => {
		expect(soundFor('give', true)).toBe('gift');
		expect(soundFor('plant', true)).toBe('select');
	});

	it('leaves strokes and furniture to the scene', () => {
		expect(soundFor('stroke', true)).toBeNull();
		expect(soundFor('use', true)).toBeNull();
	});

	it('plays nothing for a rejected command', () => {
		expect(soundFor('plant', false)).toBeNull();
	});

	it('plays nothing for an unknown command', () => {
		expect(soundFor('dance', true)).toBeNull();
	});
});
