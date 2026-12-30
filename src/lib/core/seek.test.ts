import { describe, expect, it } from 'vitest';
import {
	call,
	CHOOSE_SECONDS,
	COUNT_SECONDS,
	countAt,
	createSeek,
	FIRST_CLUE,
	CLUE_GAP,
	FOUND_SECONDS,
	GIGGLE_SECONDS,
	guess,
	hideIn,
	makeNoise,
	PATIENCE_SECONDS,
	searched,
	SHUT_SECONDS,
	startSeek,
	stepSeek,
	stopSeek,
	tempt,
	type Seek
} from './seek.ts';

const places = ['box', 'tunnel', 'sofa'];
const catHides: Seek = { ...createSeek(), hider: 'cat' };

function counting(random = 0): Seek {
	return startSeek(catHides, places, () => random).seek;
}

function choosing(): Seek {
	return startSeek(createSeek(), places, () => 0).seek;
}

function sought(random = 0): Seek {
	return hideIn(choosing(), 'sofa', places, () => random).seek;
}

function seeking(): Seek {
	return stepSeek(counting(), COUNT_SECONDS).seek;
}

describe('startSeek', () => {
	it('lets the player hide first', () => {
		const { seek, events } = startSeek(createSeek(), places, () => 0);
		expect(seek).toMatchObject({ phase: 'choosing', hider: 'player', place: null });
		expect(events).toEqual([{ type: 'wait' }]);
	});

	it('dashes off to one of the places', () => {
		const { seek, events } = startSeek(catHides, places, () => 0.5);
		expect(seek).toMatchObject({ phase: 'counting', place: 'tunnel', hidden: false });
		expect(events).toEqual([{ type: 'dash' }]);
	});

	it('never picks the last place again', () => {
		const last: Seek = { ...catHides, last: 'box' };
		for (const roll of [0, 0.3, 0.6, 0.999, 1]) {
			expect(startSeek(last, places, () => roll).seek.place).not.toBe('box');
		}
	});

	it('does nothing during a round', () => {
		const seek = seeking();
		expect(startSeek(seek, places, () => 0.9)).toEqual({ seek, events: [] });
	});
});

describe('counting', () => {
	it('hides her once, after the eyes are shut', () => {
		const early = stepSeek(counting(), SHUT_SECONDS / 2);
		expect(early.events).toEqual([]);
		const shut = stepSeek(early.seek, SHUT_SECONDS);
		expect(shut.events).toEqual([
			{ type: 'hide', place: 'box' },
			{ type: 'count', number: 3 }
		]);
		expect(stepSeek(shut.seek, 0.1).events).toEqual([]);
	});

	it('still hides her when one slow frame skips the whole count', () => {
		const { seek, events } = stepSeek(counting(), COUNT_SECONDS);
		expect(seek).toMatchObject({ phase: 'seeking', hidden: true });
		expect(events).toEqual([{ type: 'hide', place: 'box' }]);
	});

	it('says each number once', () => {
		let seek = counting();
		const numbers: number[] = [];
		for (let time = 0; time < COUNT_SECONDS; time += 0.05) {
			const step = stepSeek(seek, 0.05);
			seek = step.seek;
			for (const event of step.events) if (event.type === 'count') numbers.push(event.number);
		}
		expect(numbers).toEqual([3, 2, 1]);
	});

	it('counts 3, 2, 1', () => {
		const at = (elapsed: number) => countAt({ ...counting(), elapsed });
		expect(at(0)).toBeNull();
		expect([0.71, 1.51, 2.31, COUNT_SECONDS].map(at)).toEqual([3, 2, 1, 1]);
		expect(countAt(seeking())).toBeNull();
	});
});

describe('seeking', () => {
	it('gives a rustle first, then a peek', () => {
		const first = stepSeek(seeking(), FIRST_CLUE);
		expect(first.events).toEqual([{ type: 'rustle', place: 'box' }]);
		expect(stepSeek(first.seek, CLUE_GAP / 2).events).toEqual([]);
		expect(stepSeek(first.seek, CLUE_GAP).events).toEqual([
			{ type: 'peek', place: 'box', share: 0.45 }
		]);
	});

	it('finds her in the right place', () => {
		const { seek, events } = guess(seeking(), 'box');
		expect(seek).toMatchObject({ phase: 'found', hidden: false, gaveUp: false });
		expect(events).toEqual([{ type: 'out', place: 'box' }]);
	});

	it('keeps her hidden after a wrong guess, and brings the next clue closer', () => {
		const { seek, events } = guess(seeking(), 'sofa');
		expect(seek).toMatchObject({ phase: 'seeking', place: 'box', wrong: 'sofa' });
		expect(events).toEqual([{ type: 'empty', place: 'sofa' }]);
		const later = stepSeek(seek, GIGGLE_SECONDS);
		expect(later.events).toHaveLength(1);
		expect(later.seek.wrong).toBeNull();
	});

	it('answers a call with a meow and a peek', () => {
		expect(call(seeking()).events).toEqual([
			{ type: 'meow' },
			{ type: 'peek', place: 'box', share: 0.45 }
		]);
	});

	it('shows more of her with each peek', () => {
		let seek = seeking();
		const shares = [1, 2, 3, 4].map(() => {
			const step = call(seek);
			seek = step.seek;
			return step.events.map((event) => (event.type === 'peek' ? event.share : 0)).at(-1);
		});
		expect(shares).toEqual([0.45, 0.7, 1, 1]);
	});

	it('rustles for the laser', () => {
		expect(tempt(seeking()).events).toEqual([{ type: 'rustle', place: 'box' }]);
	});

	it('comes out by herself after a long wait', () => {
		const { seek, events } = stepSeek(seeking(), PATIENCE_SECONDS);
		expect(seek).toMatchObject({ phase: 'found', gaveUp: true });
		expect(events).toEqual([{ type: 'out', place: 'box' }]);
	});
});

describe('outside a round', () => {
	it('ignores guesses, calls and the laser', () => {
		const seek = createSeek();
		for (const step of [guess(seek, 'box'), call(seek), tempt(seek), stepSeek(seek, 1)]) {
			expect(step).toEqual({ seek, events: [] });
		}
	});

	it('ends the round, remembers the place and swaps', () => {
		const { seek } = stepSeek(guess(seeking(), 'box').seek, FOUND_SECONDS);
		expect(seek).toEqual({ ...createSeek(), hider: 'player', last: 'box' });
	});

	it('swaps at once when the next round starts early', () => {
		const found = searched(sought(), 'sofa').seek;
		expect(startSeek(found, places, () => 0).seek).toMatchObject({
			phase: 'counting',
			hider: 'cat'
		});
	});
});

describe('the player hides', () => {
	it('sends her to one or two wrong places first', () => {
		for (const roll of [0, 0.3, 0.7, 1]) {
			const { seek, events } = hideIn(choosing(), 'sofa', places, () => roll);
			expect(seek).toMatchObject({ phase: 'sought', place: 'sofa' });
			expect(seek.route.at(-1)).toBe('sofa');
			expect(new Set(seek.route).size).toBe(seek.route.length);
			expect([2, 3]).toContain(seek.route.length);
			expect(events).toEqual([
				{ type: 'tuck', place: 'sofa' },
				{ type: 'search', route: seek.route, first: true }
			]);
		}
	});

	it('takes only a real hiding place', () => {
		const seek = choosing();
		expect(hideIn(seek, 'bowl', places, () => 0)).toEqual({ seek, events: [] });
	});

	it('can stop before the player hides, and keeps the turn', () => {
		expect(stopSeek(choosing())).toEqual({ seek: createSeek(), events: [{ type: 'relax' }] });
		expect(stepSeek(choosing(), CHOOSE_SECONDS).seek).toEqual(createSeek());
		const seek = sought();
		expect(stopSeek(seek).seek).toBe(seek);
	});

	it('goes on after a wrong place and ends at the right one', () => {
		const wrong = searched(sought(), 'box');
		expect(wrong.events).toEqual([{ type: 'empty', place: 'box' }]);
		expect(wrong.seek.route).toEqual(['sofa']);
		const right = searched(wrong.seek, 'sofa');
		expect(right.seek.phase).toBe('found');
		expect(right.events).toEqual([{ type: 'caught', place: 'sofa' }]);
	});

	it('comes straight to wiggling fingers', () => {
		expect(makeNoise(sought()).events).toEqual([
			{ type: 'wiggle', place: 'sofa' },
			{ type: 'search', route: ['sofa'], first: false }
		]);
	});

	it('looks at a noise in another place first', () => {
		const { seek, events } = makeNoise(sought(), 'tunnel', places);
		expect(seek.route).toEqual(['tunnel', 'box', 'sofa']);
		expect(events[0]).toEqual({ type: 'rustle', place: 'tunnel' });
		expect(makeNoise(sought(), 'bowl', places).events).toEqual([]);
	});
});
