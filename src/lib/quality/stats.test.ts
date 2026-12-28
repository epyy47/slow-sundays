import { describe, expect, it } from 'vitest';
import {
	LoadTrial,
	RollingAverage,
	TRIAL_FRAMES,
	TRIAL_SETTLE_FRAMES,
	advanceLoadSearch,
	fpsFromInterval,
	holdsDisplayRate,
	startLoadSearch,
	type LoadSearch
} from './stats.ts';

function runSearch(limit: number, max?: number): LoadSearch {
	let search = startLoadSearch();
	for (let step = 0; step < 50 && !search.done; step++) {
		search = advanceLoadSearch(search, search.current <= limit ? 0 : 0.5, max);
	}
	return search;
}

describe('RollingAverage', () => {
	it('is null with no values', () => {
		expect(new RollingAverage(4).mean).toBeNull();
	});

	it('averages the values it holds', () => {
		const average = new RollingAverage(4);
		average.push(2);
		average.push(4);
		expect(average.mean).toBe(3);
	});

	it('drops the oldest value past its size', () => {
		const average = new RollingAverage(2);
		average.push(100);
		average.push(2);
		average.push(4);
		expect(average.mean).toBe(3);
	});

	it('is empty after a reset', () => {
		const average = new RollingAverage(2);
		average.push(5);
		average.reset();
		expect(average.mean).toBeNull();
	});
});

describe('fpsFromInterval', () => {
	it('rounds the frame rate of a mean interval', () => {
		expect(fpsFromInterval(1000 / 60)).toBe(60);
		expect(fpsFromInterval(8.4)).toBe(119);
	});

	it('is zero with no interval', () => {
		expect(fpsFromInterval(null)).toBe(0);
	});
});

describe('LoadTrial', () => {
	it('reports the late share after the settle frames and a full trial', () => {
		const trial = new LoadTrial();
		for (let index = 0; index < TRIAL_SETTLE_FRAMES; index++) expect(trial.push(true)).toBeNull();
		for (let index = 0; index < TRIAL_FRAMES - 1; index++) {
			expect(trial.push(index < TRIAL_FRAMES / 4)).toBeNull();
		}
		expect(trial.push(false)).toBe(0.25);
	});

	it('starts over after a report and after a reset', () => {
		const trial = new LoadTrial();
		for (let index = 0; index < TRIAL_SETTLE_FRAMES + TRIAL_FRAMES; index++) trial.push(true);
		expect(trial.push(false)).toBeNull();
		trial.reset();
		let share: number | null = null;
		for (let index = 0; index < TRIAL_SETTLE_FRAMES + TRIAL_FRAMES; index++)
			share = trial.push(false);
		expect(share).toBe(0);
	});
});

describe('holdsDisplayRate', () => {
	it('allows a small share of late frames', () => {
		expect(holdsDisplayRate(0.02)).toBe(true);
		expect(holdsDisplayRate(0.2)).toBe(false);
	});
});

describe('load search', () => {
	it('starts at one pass with nothing held', () => {
		expect(startLoadSearch()).toEqual({ current: 1, best: 0, failed: null, done: false });
	});

	it('raises the multiplier while the rate holds', () => {
		const next = advanceLoadSearch(startLoadSearch(), 0);
		expect(next).toEqual({ current: 2, best: 1, failed: null, done: false });
		expect(advanceLoadSearch(next, 0).current).toBe(4);
	});

	it('lowers the multiplier between the best held and the first failure', () => {
		const search = { current: 8, best: 4, failed: null, done: false };
		expect(advanceLoadSearch(search, 0.5)).toEqual({ current: 6, best: 4, failed: 8, done: false });
	});

	it('finds the highest multiplier that holds', () => {
		for (const limit of [1, 2, 3, 4, 5, 6, 7, 11, 16, 23]) {
			const search = runSearch(limit);
			expect(search.done).toBe(true);
			expect(search.best).toBe(limit);
			expect(search.current).toBe(limit);
		}
	});

	it('reports zero when one pass does not hold', () => {
		expect(runSearch(0)).toEqual({ current: 1, best: 0, failed: 1, done: true });
	});

	it('stops at the maximum', () => {
		expect(runSearch(1000, 16)).toEqual({ current: 16, best: 16, failed: null, done: true });
	});

	it('does not move once done', () => {
		const done = runSearch(4);
		expect(advanceLoadSearch(done, 0.9)).toEqual(done);
	});
});
