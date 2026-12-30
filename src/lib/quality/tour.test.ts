import { describe, expect, it } from 'vitest';
import { furniture } from '#lib/content/room.ts';
import { dueSteps, TOUR_MS, TOUR_STEPS, TourRecord, type TourStep } from './tour.ts';

describe('TOUR_STEPS', () => {
	it('covers pan, zoom and visits', () => {
		const kinds = new Set(TOUR_STEPS.map((step) => step.action.kind));
		for (const kind of ['pan', 'zoom', 'visit']) {
			expect(kinds.has(kind as never)).toBe(true);
		}
	});

	it('is in time order and ends inside the tour', () => {
		const times = TOUR_STEPS.map((step) => step.atMs);
		expect(times).toEqual([...times].sort((a, b) => a - b));
		expect(Math.max(...times)).toBeLessThan(TOUR_MS);
	});

	it('visits furniture that exists', () => {
		const ids = furniture.map((piece) => piece.id);
		for (const { action } of TOUR_STEPS) {
			if (action.kind === 'visit') expect(ids).toContain(action.furnitureId);
		}
	});
});

describe('dueSteps', () => {
	const steps: TourStep[] = [
		{ atMs: 0, action: { kind: 'zoom', to: 'in' } },
		{ atMs: 100, action: { kind: 'zoom', to: 'home' } },
		{ atMs: 200, action: { kind: 'zoom', to: 'in' } }
	];

	it('returns the steps from the start of the window up to its end', () => {
		expect(dueSteps(steps, 0, 100).map((step) => step.atMs)).toEqual([0]);
		expect(dueSteps(steps, 100, 250).map((step) => step.atMs)).toEqual([100, 200]);
	});

	it('returns each step once across adjacent windows', () => {
		const seen = [
			...dueSteps(steps, 0, 16),
			...dueSteps(steps, 16, 120),
			...dueSteps(steps, 120, 999)
		];
		expect(seen).toHaveLength(steps.length);
	});
});

describe('TourRecord', () => {
	it('reports the late share and the cpu mean and peak', () => {
		const record = new TourRecord();
		for (let frame = 0; frame < 99; frame++) record.push(false, 2);
		record.push(true, 6);
		expect(record.result).toEqual({
			frames: 100,
			lateShare: 0.01,
			cpuMeanMs: 2.04,
			cpuPeakMs: 6,
			held: true
		});
	});

	it('does not hold when too many frames are late', () => {
		const record = new TourRecord();
		for (let frame = 0; frame < 10; frame++) record.push(frame < 2, 1);
		expect(record.result.held).toBe(false);
	});

	it('does not hold with no frames, and starts again after a reset', () => {
		const record = new TourRecord();
		expect(record.result.held).toBe(false);
		record.push(true, 9);
		record.reset();
		expect(record.result).toEqual({
			frames: 0,
			lateShare: 0,
			cpuMeanMs: 0,
			cpuPeakMs: 0,
			held: false
		});
	});
});
