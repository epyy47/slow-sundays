import { MAX_LOAD } from './flags.ts';

// --- Load trial ---
export const TRIAL_SETTLE_FRAMES = 30;
export const TRIAL_FRAMES = 120;
export const HELD_LATE_SHARE = 0.05;

export class RollingAverage {
	#values: number[] = [];
	#sum = 0;
	#size: number;

	constructor(size: number) {
		this.#size = size;
	}

	get mean(): number | null {
		return this.#values.length === 0 ? null : this.#sum / this.#values.length;
	}

	push(value: number): void {
		this.#values.push(value);
		this.#sum += value;
		if (this.#values.length > this.#size) this.#sum -= this.#values.shift() ?? 0;
	}

	reset(): void {
		this.#values = [];
		this.#sum = 0;
	}
}

export function fpsFromInterval(meanIntervalMs: number | null): number {
	if (meanIntervalMs === null || meanIntervalMs <= 0) return 0;
	return Math.round(1000 / meanIntervalMs);
}

export class LoadTrial {
	#frames = 0;
	#late = 0;

	push(late: boolean): number | null {
		this.#frames++;
		if (this.#frames <= TRIAL_SETTLE_FRAMES) return null;
		if (late) this.#late++;
		if (this.#frames < TRIAL_SETTLE_FRAMES + TRIAL_FRAMES) return null;
		const share = this.#late / TRIAL_FRAMES;
		this.reset();
		return share;
	}

	reset(): void {
		this.#frames = 0;
		this.#late = 0;
	}
}

export function holdsDisplayRate(lateShare: number): boolean {
	return lateShare <= HELD_LATE_SHARE;
}

// --- Load search ---
export interface LoadSearch {
	current: number;
	best: number;
	failed: number | null;
	done: boolean;
}

export function startLoadSearch(): LoadSearch {
	return { current: 1, best: 0, failed: null, done: false };
}

export function advanceLoadSearch(
	search: LoadSearch,
	lateShare: number,
	max: number = MAX_LOAD
): LoadSearch {
	if (search.done) return search;
	const held = holdsDisplayRate(lateShare);
	const best = held ? search.current : search.best;
	const failed = held ? search.failed : search.current;
	if (failed === null) {
		if (best >= max) return { current: max, best, failed, done: true };
		return { current: Math.min(best * 2, max), best, failed, done: false };
	}
	if (failed - best <= 1) return { current: Math.max(best, 1), best, failed, done: true };
	return { current: Math.floor((best + failed) / 2), best, failed, done: false };
}
