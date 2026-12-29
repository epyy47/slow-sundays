import { describe, expect, it } from 'vitest';
import { renderCss, renderTs, validateTokens } from './tokens.ts';

const tokens = {
	colours: { grassLight: '#a7cf28', buttonShade: '#d77e07' },
	radii: { pill: '999px', sheetTop: '1.5rem 1.5rem 0 0' },
	shadows: { buttonEdge: '0 0.15rem 0 var(--button-shade)' }
};

describe('renderCss', () => {
	it('writes each colour as a kebab-case custom property', () => {
		const css = renderCss(tokens);
		expect(css).toContain(':root {');
		expect(css).toContain('\t--grass-light: #a7cf28;');
		expect(css).toContain('\t--button-shade: #d77e07;');
	});

	it('writes each radius with the radius prefix', () => {
		const css = renderCss(tokens);
		expect(css).toContain('\t--radius-pill: 999px;');
		expect(css).toContain('\t--radius-sheet-top: 1.5rem 1.5rem 0 0;');
	});

	it('writes each shadow with the shadow prefix', () => {
		expect(renderCss(tokens)).toContain('\t--shadow-button-edge: 0 0.15rem 0 var(--button-shade);');
	});

	it('writes the colours, then the radii, then the shadows', () => {
		const css = renderCss(tokens);
		const colour = css.indexOf('--button-shade:');
		const radius = css.indexOf('--radius-pill:');
		const shadow = css.indexOf('--shadow-button-edge:');
		expect(colour).toBeLessThan(radius);
		expect(radius).toBeLessThan(shadow);
	});
});

describe('renderTs', () => {
	it('writes the colours as a const object', () => {
		const ts = renderTs(tokens);
		expect(ts).toContain('export const tokens = {');
		expect(ts).toContain("\tgrassLight: '#a7cf28',");
		expect(ts).toContain('} as const;');
	});

	it('leaves out the radii and the shadows', () => {
		const ts = renderTs(tokens);
		expect(ts).not.toContain('pill');
		expect(ts).not.toContain('buttonEdge');
	});
});

describe('validateTokens', () => {
	it('accepts the three sections', () => {
		expect(validateTokens(tokens)).toEqual(tokens);
	});

	it('rejects a missing section', () => {
		expect(() => validateTokens({ colours: tokens.colours, radii: tokens.radii })).toThrow(
			/shadows/
		);
	});

	it('rejects a colour that is not a hex colour', () => {
		expect(() => validateTokens({ ...tokens, colours: { water: 'teal' } })).toThrow(/water/);
	});

	it('rejects a colour name that is not camelCase', () => {
		expect(() => validateTokens({ ...tokens, colours: { 'grass-light': '#a7cf28' } })).toThrow(
			/grass-light/
		);
	});

	it('rejects an empty radius', () => {
		expect(() => validateTokens({ ...tokens, radii: { pill: ' ' } })).toThrow(/pill/);
	});

	it('rejects a radius name that is not camelCase', () => {
		expect(() => validateTokens({ ...tokens, radii: { 'sheet-top': '1rem' } })).toThrow(
			/sheet-top/
		);
	});

	it('rejects a shadow that is not a string', () => {
		expect(() => validateTokens({ ...tokens, shadows: { float: 4 } })).toThrow(/float/);
	});

	it('rejects a shadow name that is not camelCase', () => {
		expect(() => validateTokens({ ...tokens, shadows: { 'button-edge': 'none' } })).toThrow(
			/button-edge/
		);
	});
});
