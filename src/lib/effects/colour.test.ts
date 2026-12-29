import { describe, expect, it } from 'vitest';
import { linearRgb } from './colour.ts';

describe('linearRgb', () => {
	it('maps black and white to the ends of the range', () => {
		expect(linearRgb('#000000')).toEqual([0, 0, 0]);
		expect(linearRgb('#ffffff')).toEqual([1, 1, 1]);
	});

	it('converts each sRGB channel to linear light', () => {
		const [r, g, b] = linearRgb('#80ff0a');
		expect(r).toBeCloseTo(0.2158605, 6);
		expect(g).toBe(1);
		expect(b).toBeCloseTo(0.0030353, 6);
	});

	it('returns the same triple for the same colour', () => {
		expect(linearRgb('#fdce31')).toBe(linearRgb('#fdce31'));
	});

	it('rejects a value that is not a six-digit hex colour', () => {
		expect(() => linearRgb('#fff')).toThrow(RangeError);
		expect(() => linearRgb('red')).toThrow(RangeError);
	});
});
