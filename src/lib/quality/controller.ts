import { DEFAULT_TIER, higherTier, lowerTier, type Tier } from './tiers.ts';

// --- Late frames ---
export const LATE_FACTOR = 1.5;
export const MAX_INTERVAL_MS = 250;

// --- Step down ---
export const WINDOW_MS = 2000;
export const MIN_WINDOW_MS = 1000;
export const MIN_WINDOW_SAMPLES = 20;
export const STEP_DOWN_LATE_SHARE = 0.2;

// --- Step up ---
export const STABLE_MS = 20_000;
export const STEP_UP_LATE_SHARE = 0.02;
export const MAX_TIER_FAILURES = 2;

// --- Settling after a reset ---
export const SETTLE_FRAMES = 10;

// --- Display interval estimate ---
export const DISPLAY_SAMPLES = 120;
export const DISPLAY_MIN_SAMPLES = 30;
export const DISPLAY_REFRESH_FRAMES = 30;
export const DISPLAY_CLUSTER_SHARE = 0.25;
export const DISPLAY_CLUSTER_SPREAD = 1.25;
export const DISPLAY_DROP_FACTOR = 0.9;

export interface TierControllerOptions {
	tier?: Tier;
	forced?: Tier | null;
}

export function isLate(intervalMs: number, displayIntervalMs: number): boolean {
	return intervalMs > displayIntervalMs * LATE_FACTOR;
}

export function estimateDisplayInterval(intervals: readonly number[]): number | null {
	if (intervals.length < DISPLAY_MIN_SAMPLES) return null;
	const sorted = [...intervals].sort((a, b) => a - b);
	const needed = Math.ceil(sorted.length * DISPLAY_CLUSTER_SHARE);
	for (let start = 0; start + needed <= sorted.length; start++) {
		const limit = sorted[start] * DISPLAY_CLUSTER_SPREAD;
		if (sorted[start + needed - 1] > limit) continue;
		let sum = 0;
		let count = 0;
		for (let index = start; index < sorted.length && sorted[index] <= limit; index++) {
			sum += sorted[index];
			count++;
		}
		return sum / count;
	}
	return null;
}

export class TierController {
	#auto: Tier;
	#forced: Tier | null;
	#failures: Record<Tier, number> = { low: 0, medium: 0, high: 0 };

	#display: number | null = null;
	#displaySamples: number[] = [];
	#sinceEstimate = 0;

	#windowIntervals: number[] = [];
	#windowLate: boolean[] = [];
	#windowMs = 0;
	#windowLateCount = 0;

	#stableMs = 0;
	#stableFrames = 0;
	#stableLate = 0;

	#settle = SETTLE_FRAMES;

	constructor(options: TierControllerOptions = {}) {
		this.#auto = options.tier ?? DEFAULT_TIER;
		this.#forced = options.forced ?? null;
	}

	get tier(): Tier {
		return this.#forced ?? this.#auto;
	}

	get forced(): boolean {
		return this.#forced !== null;
	}

	get displayIntervalMs(): number | null {
		return this.#display;
	}

	get lateShare(): number | null {
		if (this.#windowIntervals.length < MIN_WINDOW_SAMPLES) return null;
		if (this.#windowMs < MIN_WINDOW_MS) return null;
		return this.#windowLateCount / this.#windowIntervals.length;
	}

	force(tier: Tier | null): void {
		if (tier === this.#forced) return;
		this.#forced = tier;
		this.#reset();
	}

	interrupt(): void {
		this.#reset();
	}

	frame(intervalMs: number, rendered = true): Tier {
		if (!(intervalMs > 0) || intervalMs > MAX_INTERVAL_MS) return this.tier;
		this.#sample(intervalMs);
		if (!rendered || this.#display === null) return this.tier;
		if (this.#settle > 0) {
			this.#settle--;
			return this.tier;
		}
		const late = isLate(intervalMs, this.#display);
		this.#push(intervalMs, late);
		if (this.#forced === null) this.#judge();
		return this.tier;
	}

	// --- Display interval ---
	#sample(intervalMs: number): void {
		this.#displaySamples.push(intervalMs);
		if (this.#displaySamples.length > DISPLAY_SAMPLES) this.#displaySamples.shift();
		this.#sinceEstimate++;
		if (this.#display !== null && this.#sinceEstimate < DISPLAY_REFRESH_FRAMES) return;
		const estimate = estimateDisplayInterval(this.#displaySamples);
		if (estimate === null) return;
		this.#sinceEstimate = 0;
		if (this.#display === null || estimate < this.#display * DISPLAY_DROP_FACTOR) {
			this.#display = estimate;
		}
	}

	// --- Rolling window ---
	#push(intervalMs: number, late: boolean): void {
		this.#windowIntervals.push(intervalMs);
		this.#windowLate.push(late);
		this.#windowMs += intervalMs;
		if (late) this.#windowLateCount++;
		while (this.#windowMs > WINDOW_MS && this.#windowIntervals.length > 1) {
			this.#windowMs -= this.#windowIntervals.shift() ?? 0;
			if (this.#windowLate.shift() === true) this.#windowLateCount--;
		}
		this.#stableMs += intervalMs;
		this.#stableFrames++;
		if (late) this.#stableLate++;
	}

	// --- Tier steps ---
	#judge(): void {
		const share = this.lateShare;
		if (share !== null && share > STEP_DOWN_LATE_SHARE) {
			this.#stepDown();
			return;
		}
		if (this.#stableMs < STABLE_MS) return;
		const stable = this.#stableLate / this.#stableFrames < STEP_UP_LATE_SHARE;
		this.#resetStable();
		if (stable) this.#stepUp();
	}

	#stepDown(): void {
		const lower = lowerTier(this.#auto);
		if (lower !== null) {
			this.#failures[this.#auto]++;
			this.#auto = lower;
		}
		this.#reset();
	}

	#stepUp(): void {
		const higher = higherTier(this.#auto);
		if (higher === null || this.#failures[higher] >= MAX_TIER_FAILURES) return;
		this.#auto = higher;
		this.#reset();
	}

	#resetStable(): void {
		this.#stableMs = 0;
		this.#stableFrames = 0;
		this.#stableLate = 0;
	}

	#reset(): void {
		this.#windowIntervals = [];
		this.#windowLate = [];
		this.#windowMs = 0;
		this.#windowLateCount = 0;
		this.#resetStable();
		this.#settle = SETTLE_FRAMES;
	}
}
