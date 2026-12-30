import { describe, expect, it } from 'vitest';
import { addStroke, createPetting, type PettingReaction } from './petting.ts';

function strokes(count: number, apart: number): PettingReaction[] {
	let petting = createPetting();
	return Array.from({ length: count }, (_, index) => {
		const next = addStroke(petting, 100 + index * apart);
		petting = next.petting;
		return next.reaction;
	});
}

describe('addStroke', () => {
	it('purrs first, then warns, then chomps when the strokes come fast', () => {
		const reactions = strokes(12, 0.3);
		const warned = reactions.indexOf('warn');
		const chomped = reactions.indexOf('chomp');
		expect(reactions.slice(0, 3)).toEqual(['purr', 'purr', 'purr']);
		expect(warned).toBeGreaterThan(2);
		expect(chomped).toBeGreaterThan(warned + 1);
	});

	it('only purrs when the strokes are slow', () => {
		expect(new Set(strokes(40, 2))).toEqual(new Set(['purr']));
	});

	it('forgets old strokes after a rest', () => {
		let petting = createPetting();
		for (let index = 0; index < 6; index++) petting = addStroke(petting, index * 0.1).petting;
		expect(addStroke(petting, 60).reaction).toBe('purr');
	});

	it('stays ready to chomp while a chomp is not possible', () => {
		expect(strokes(30, 0.1).slice(-3)).toEqual(['chomp', 'chomp', 'chomp']);
	});
});
