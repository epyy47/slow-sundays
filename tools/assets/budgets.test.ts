import { describe, expect, it } from 'vitest';
import { BUDGETS, checkBudgets } from './budgets.ts';

describe('asset budgets', () => {
	it('has the agreed limits', () => {
		expect(BUDGETS).toEqual({
			modelBytes: 150_000,
			modelTriangles: 5_000,
			totalBytes: 2_000_000
		});
	});

	it('passes models at the limits', () => {
		const models = [{ id: 'stall', bytes: 150_000, triangles: 5_000 }];
		expect(checkBudgets(models, 2_000_000)).toEqual([]);
	});

	it('reports a model over the byte limit', () => {
		const violations = checkBudgets([{ id: 'stall', bytes: 150_001, triangles: 10 }], 150_001);
		expect(violations).toHaveLength(1);
		expect(violations[0]).toContain('stall');
		expect(violations[0]).toContain('150001');
	});

	it('reports a model over the triangle limit', () => {
		const violations = checkBudgets([{ id: 'tree-a', bytes: 10, triangles: 5_001 }], 10);
		expect(violations).toHaveLength(1);
		expect(violations[0]).toContain('tree-a');
		expect(violations[0]).toContain('5001');
	});

	it('reports both limits for one model', () => {
		expect(checkBudgets([{ id: 'well', bytes: 200_000, triangles: 9_000 }], 200_000)).toHaveLength(
			2
		);
	});

	it('reports a total over the limit', () => {
		const violations = checkBudgets([], 2_000_001);
		expect(violations).toHaveLength(1);
		expect(violations[0]).toContain('2000001');
	});
});
