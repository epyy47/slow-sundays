import { describe, expect, it } from 'vitest';
import { linearRgb } from './colour.ts';
import { EFFECT_IDS, POOL_CAPACITY, recipes, SHAPES } from './recipes.ts';

describe('recipes', () => {
	it('has one recipe for each effect', () => {
		expect(Object.keys(recipes).sort()).toEqual([...EFFECT_IDS].sort());
	});

	it.each(EFFECT_IDS)('gives %s a count, a known shape, colours and a lifetime', (id) => {
		const recipe = recipes[id];
		expect(recipe.count).toBeGreaterThanOrEqual(1);
		expect(Number.isInteger(recipe.count)).toBe(true);
		expect(SHAPES).toContain(recipe.shape);
		expect(recipe.colours.length).toBeGreaterThanOrEqual(1);
		for (const colour of recipe.colours) expect(linearRgb(colour)).toHaveLength(3);
		expect(recipe.life[0]).toBeGreaterThan(0);
		expect(recipe.life[1]).toBeGreaterThanOrEqual(recipe.life[0]);
		expect(recipe.speed[1]).toBeGreaterThanOrEqual(recipe.speed[0]);
		expect(recipe.lift[1]).toBeGreaterThanOrEqual(recipe.lift[0]);
		expect(recipe.fade[0]).toBeGreaterThanOrEqual(0);
		expect(recipe.fade[0]).toBeLessThan(recipe.fade[1]);
		expect(recipe.fade[1]).toBeLessThan(1);
	});

	it('fits all the effects in the pool at the same time', () => {
		const total = EFFECT_IDS.reduce((sum, id) => sum + recipes[id].count, 0);
		expect(total).toBeLessThanOrEqual(POOL_CAPACITY / 2);
	});
});
