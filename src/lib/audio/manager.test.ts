import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { sounds, soundPath } from '#lib/content/sounds.ts';
import { pickRecording } from './manager.ts';

describe('pickRecording', () => {
	it('does not repeat the last recording', () => {
		for (const roll of [0, 0.4, 0.999, 1]) {
			expect(pickRecording(['a', 'b', 'c'], 'b', () => roll)).not.toBe('b');
		}
	});

	it('repeats the only recording', () => {
		expect(pickRecording(['a'], 'a', () => 0.5)).toBe('a');
	});
});

describe('recordings', () => {
	it.each(Object.values(sounds).flat())('has a file for %s', (recording) => {
		expect(existsSync(resolve('static', soundPath(recording).slice(1)))).toBe(true);
	});
});
