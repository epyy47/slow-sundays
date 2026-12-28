import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { cropModels } from '#lib/content/cropModels.ts';
import { crops } from '#lib/content/crops.ts';
import { ATLAS_PATH, models } from './manifest.ts';

const staticDir = resolve(import.meta.dirname, '../../../static');
const entries = Object.entries(models);

describe('asset manifest', () => {
	it('has models', () => {
		expect(entries.length).toBeGreaterThan(0);
	});

	it('points every entry at a file under static with the recorded size', () => {
		for (const [id, model] of entries) {
			const file = resolve(staticDir, model.path);
			expect(existsSync(file), id).toBe(true);
			expect(statSync(file).size, id).toBe(model.bytes);
		}
	});

	it('ships the shared atlas when a model uses it', () => {
		expect(entries.some(([, model]) => model.usesAtlas)).toBe(true);
		expect(existsSync(resolve(staticDir, ATLAS_PATH))).toBe(true);
	});

	it('records triangles and bounds for every entry', () => {
		for (const [id, model] of entries) {
			expect(model.triangles, id).toBeGreaterThan(0);
			for (const axis of [0, 1, 2]) {
				expect(model.bounds.max[axis], id).toBeGreaterThanOrEqual(model.bounds.min[axis]);
			}
		}
	});

	it('has stages 1 to 4 and ripe for every crop', () => {
		const ids = new Set(Object.keys(models));
		for (const crop of crops) {
			for (const stage of ['1', '2', '3', '4', 'ripe']) {
				expect(ids.has(`crop-${crop.id}-${stage}`), `crop-${crop.id}-${stage}`).toBe(true);
			}
		}
	});

	it('has a model in the manifest for every growth step of every crop', () => {
		const ids = new Set(Object.keys(models));
		for (const crop of crops) {
			const entry = cropModels[crop.id];
			expect(entry, crop.id).toBeDefined();
			expect(entry.growing.length, crop.id).toBeGreaterThan(0);
			for (const id of [...entry.growing, entry.ready]) {
				expect(ids.has(id), id).toBe(true);
			}
		}
	});
});
