import { describe, expect, it } from 'vitest';
import { parseFlags } from './flags.ts';

describe('parseFlags', () => {
	it('has everything off with no query', () => {
		expect(parseFlags('')).toEqual({ debug: false, tier: null, load: 1, tour: false });
	});

	it('shows the overlay for debug and for the fps alias', () => {
		expect(parseFlags('?debug').debug).toBe(true);
		expect(parseFlags('?fps').debug).toBe(true);
	});

	it('reads a forced tier and ignores an unknown one', () => {
		expect(parseFlags('?tier=low').tier).toBe('low');
		expect(parseFlags('?tier=high').tier).toBe('high');
		expect(parseFlags('?tier=ultra').tier).toBeNull();
	});

	it('reads a load multiplier as a whole number in range', () => {
		expect(parseFlags('?load=4').load).toBe(4);
		expect(parseFlags('?load=2.7').load).toBe(2);
		expect(parseFlags('?load=0').load).toBe(1);
		expect(parseFlags('?load=abc').load).toBe(1);
		expect(parseFlags('?load=9999').load).toBe(64);
	});

	it('shows the overlay when a load flag is given', () => {
		expect(parseFlags('?load=auto').debug).toBe(true);
		expect(parseFlags('?load=4').debug).toBe(true);
		expect(parseFlags('?tier=low').debug).toBe(false);
	});

	it('reads the auto load search', () => {
		expect(parseFlags('?debug&tier=medium&load=auto')).toEqual({
			debug: true,
			tier: 'medium',
			load: 'auto',
			tour: false
		});
	});

	it('reads the tour flag and shows the overlay for it', () => {
		expect(parseFlags('?tour&tier=medium&load=4')).toEqual({
			debug: true,
			tier: 'medium',
			load: 4,
			tour: true
		});
	});
});
