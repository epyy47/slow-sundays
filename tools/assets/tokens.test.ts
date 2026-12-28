import { describe, expect, it } from 'vitest';
import { renderCss, renderTs, validateTokens } from './tokens.ts';

const tokens = { grassLight: '#a7cf28', buttonShade: '#d77e07' };

describe('renderCss', () => {
	it('writes each token as a kebab-case custom property', () => {
		const css = renderCss(tokens);
		expect(css).toContain(':root {');
		expect(css).toContain('\t--grass-light: #a7cf28;');
		expect(css).toContain('\t--button-shade: #d77e07;');
	});
});

describe('renderTs', () => {
	it('writes the tokens as a const object', () => {
		const ts = renderTs(tokens);
		expect(ts).toContain('export const tokens = {');
		expect(ts).toContain("\tgrassLight: '#a7cf28',");
		expect(ts).toContain('} as const;');
	});
});

describe('validateTokens', () => {
	it('accepts six-digit hex colours', () => {
		expect(validateTokens(tokens)).toEqual(tokens);
	});

	it('rejects a value that is not a hex colour', () => {
		expect(() => validateTokens({ water: 'teal' })).toThrow(/water/);
	});

	it('rejects a name that is not camelCase', () => {
		expect(() => validateTokens({ 'grass-light': '#a7cf28' })).toThrow(/grass-light/);
	});
});
