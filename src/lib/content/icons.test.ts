import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { crops } from './crops.ts';
import { icons } from './icons.ts';
import { items } from './items.ts';
import { pets } from './pets.ts';

const staticDir = resolve(import.meta.dirname, '../../../static');

describe('icons', () => {
	it('has an icon for every crop, item and pet', () => {
		for (const { id } of [...crops, ...items, ...pets]) {
			expect(icons[id], id).toBeDefined();
		}
	});

	it('has the coin and the heart', () => {
		expect(icons.coin).toBeDefined();
		expect(icons.heart).toBeDefined();
	});

	it('points every icon at a file under static', () => {
		for (const [id, path] of Object.entries(icons)) {
			expect(existsSync(resolve(staticDir, path)), id).toBe(true);
		}
	});
});
