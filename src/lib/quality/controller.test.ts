import { describe, expect, it } from 'vitest';
import {
	DISPLAY_MIN_SAMPLES,
	MAX_INTERVAL_MS,
	STABLE_MS,
	TierController,
	WINDOW_MS,
	estimateDisplayInterval,
	isLate
} from './controller.ts';

const HZ_60 = 1000 / 60;
const HZ_120 = 1000 / 120;
const CALIBRATION_FRAMES = DISPLAY_MIN_SAMPLES * 2;

function feed(controller: TierController, intervalMs: number, durationMs: number, rendered = true) {
	for (let elapsed = 0; elapsed < durationMs; elapsed += intervalMs) {
		controller.frame(intervalMs, rendered);
	}
}

function calibrated(displayMs = HZ_60, options?: ConstructorParameters<typeof TierController>[0]) {
	const controller = new TierController(options);
	for (let index = 0; index < CALIBRATION_FRAMES; index++) controller.frame(displayMs, false);
	return controller;
}

function loadUntilChange(controller: TierController, intervalMs: number) {
	const before = controller.tier;
	for (let index = 0; index < 1000 && controller.tier === before; index++) {
		controller.frame(intervalMs);
	}
}

describe('estimateDisplayInterval', () => {
	it('is null for too few samples', () => {
		expect(estimateDisplayInterval([HZ_60, HZ_60])).toBeNull();
	});

	it('finds the fastest stable interval among dropped frames', () => {
		const samples = Array.from({ length: 60 }, (_, index) => (index % 3 === 0 ? HZ_60 : HZ_60 * 2));
		expect(estimateDisplayInterval(samples)).toBeCloseTo(HZ_60, 5);
	});

	it('skips a few stray short intervals', () => {
		const samples = Array.from({ length: 60 }, (_, index) => (index % 20 === 0 ? 4 : HZ_60));
		expect(estimateDisplayInterval(samples)).toBeCloseTo(HZ_60, 5);
	});
});

describe('display interval', () => {
	it('is unknown before enough frames arrive', () => {
		const controller = new TierController();
		for (let index = 0; index < DISPLAY_MIN_SAMPLES - 1; index++) controller.frame(HZ_60, false);
		expect(controller.displayIntervalMs).toBeNull();
	});

	it('is estimated from a 60 Hz stream', () => {
		expect(calibrated(HZ_60).displayIntervalMs).toBeCloseTo(HZ_60, 5);
	});

	it('is estimated from a 120 Hz stream', () => {
		expect(calibrated(HZ_120).displayIntervalMs).toBeCloseTo(HZ_120, 5);
	});

	it('is estimated from whole-millisecond timestamps', () => {
		const controller = new TierController();
		for (let index = 0; index < 120; index++) controller.frame(index % 3 === 0 ? 16 : 17, false);
		expect(controller.displayIntervalMs).toBeGreaterThan(16.5);
		expect(controller.displayIntervalMs).toBeLessThan(16.8);
	});

	it('does not rise when the frames slow down', () => {
		const controller = calibrated(HZ_60, { forced: 'medium' });
		feed(controller, HZ_60 * 2, 10_000);
		expect(controller.displayIntervalMs).toBeCloseTo(HZ_60, 5);
	});

	it('drops when a faster stable rate appears', () => {
		const controller = calibrated(HZ_60);
		feed(controller, HZ_120, 2000, false);
		expect(controller.displayIntervalMs).toBeCloseTo(HZ_120, 5);
	});
});

describe('isLate', () => {
	it('is true above one and a half display intervals', () => {
		expect(isLate(HZ_60 * 2, HZ_60)).toBe(true);
		expect(isLate(HZ_60 * 1.2, HZ_60)).toBe(false);
	});
});

describe('TierController', () => {
	it('starts at medium, or at the tier passed in', () => {
		expect(new TierController().tier).toBe('medium');
		expect(new TierController({ tier: 'high' }).tier).toBe('high');
	});

	it('steps down one tier under sustained load', () => {
		const controller = calibrated(HZ_60, { tier: 'high' });
		feed(controller, HZ_60 * 2, WINDOW_MS);
		expect(controller.tier).toBe('medium');
	});

	it('keeps stepping down while the load stays', () => {
		const controller = calibrated(HZ_60, { tier: 'high' });
		feed(controller, HZ_60 * 2, WINDOW_MS * 3);
		expect(controller.tier).toBe('low');
	});

	it('steps down under sustained load on a 120 Hz display', () => {
		const controller = calibrated(HZ_120);
		feed(controller, HZ_120 * 2, WINDOW_MS);
		expect(controller.tier).toBe('low');
	});

	it('steps down when a quarter of the frames are late', () => {
		const controller = calibrated();
		for (let index = 0; index < 200; index++) controller.frame(index % 4 === 0 ? HZ_60 * 2 : HZ_60);
		expect(controller.tier).toBe('low');
	});

	it('does not step down on a single hitch', () => {
		const controller = calibrated();
		feed(controller, HZ_60, 1500);
		controller.frame(120);
		feed(controller, HZ_60, 1500);
		expect(controller.tier).toBe('medium');
	});

	it('does not judge before the display interval is known', () => {
		const controller = new TierController();
		for (let index = 0; index < DISPLAY_MIN_SAMPLES - 1; index++) controller.frame(100);
		expect(controller.tier).toBe('medium');
	});

	it('does not judge a short burst of late frames', () => {
		const controller = calibrated();
		for (let index = 0; index < 12; index++) controller.frame(HZ_60 * 2);
		expect(controller.tier).toBe('medium');
		expect(controller.lateShare).toBeNull();
	});

	it('does not count frames that follow an idle frame', () => {
		const controller = calibrated();
		feed(controller, HZ_60 * 2, WINDOW_MS * 2, false);
		expect(controller.tier).toBe('medium');
	});

	it('judges sparse bursts once they add up', () => {
		const controller = calibrated();
		for (let burst = 0; burst < 8; burst++) {
			for (let index = 0; index < 10; index++) controller.frame(HZ_60 * 2);
			feed(controller, HZ_60, 3000, false);
		}
		expect(controller.tier).toBe('low');
	});

	it('steps up one tier after a long stable period', () => {
		const controller = calibrated();
		feed(controller, HZ_60, STABLE_MS * 0.9);
		expect(controller.tier).toBe('medium');
		feed(controller, HZ_60, STABLE_MS * 0.2);
		expect(controller.tier).toBe('high');
	});

	it('does not step up when the period has too many late frames', () => {
		const controller = calibrated();
		for (let index = 0; index < 3000; index++)
			controller.frame(index % 20 === 0 ? HZ_60 * 2 : HZ_60);
		expect(controller.tier).toBe('medium');
	});

	it('locks below a tier that failed twice', () => {
		const controller = calibrated();
		feed(controller, HZ_60, STABLE_MS * 1.1);
		expect(controller.tier).toBe('high');
		loadUntilChange(controller, HZ_60 * 2);
		expect(controller.tier).toBe('medium');

		feed(controller, HZ_60, STABLE_MS * 1.1);
		expect(controller.tier).toBe('high');
		loadUntilChange(controller, HZ_60 * 2);
		expect(controller.tier).toBe('medium');

		feed(controller, HZ_60, STABLE_MS * 5);
		expect(controller.tier).toBe('medium');
	});

	it('holds a forced tier under load and when stable', () => {
		const controller = calibrated(HZ_60, { forced: 'high' });
		expect(controller.forced).toBe(true);
		feed(controller, HZ_60 * 3, WINDOW_MS * 4);
		expect(controller.tier).toBe('high');

		controller.force('low');
		feed(controller, HZ_60, STABLE_MS * 2);
		expect(controller.tier).toBe('low');
	});

	it('returns to automatic tiers when the override is cleared', () => {
		const controller = calibrated(HZ_60, { forced: 'high' });
		controller.force(null);
		expect(controller.forced).toBe(false);
		expect(controller.tier).toBe('medium');
		feed(controller, HZ_60 * 2, WINDOW_MS);
		expect(controller.tier).toBe('low');
	});

	it('still reports the late share with a forced tier', () => {
		const controller = calibrated(HZ_60, { forced: 'medium' });
		feed(controller, HZ_60 * 2, WINDOW_MS);
		expect(controller.lateShare).toBe(1);
	});

	it('ignores the gap from a hidden tab', () => {
		const controller = calibrated();
		for (let index = 0; index < 200; index++) controller.frame(MAX_INTERVAL_MS + 1 + index * 100);
		expect(controller.tier).toBe('medium');
		expect(controller.displayIntervalMs).toBeCloseTo(HZ_60, 5);
	});

	it('resets the window when the page hides or resumes', () => {
		const controller = calibrated();
		feed(controller, HZ_60 * 2, WINDOW_MS * 0.4);
		controller.interrupt();
		feed(controller, HZ_60 * 2, WINDOW_MS * 0.4);
		expect(controller.tier).toBe('medium');
		expect(controller.displayIntervalMs).toBeCloseTo(HZ_60, 5);
	});

	it('resets the window after a tier change', () => {
		const controller = calibrated(HZ_60, { tier: 'high' });
		loadUntilChange(controller, HZ_60 * 2);
		expect(controller.tier).toBe('medium');
		expect(controller.lateShare).toBeNull();
	});
});
