import { holdsDisplayRate } from './stats.ts';

// --- Script ---
export type TourZoom = 'in' | 'out' | 'home';

export type TourAction =
	| { kind: 'pan'; x: number; z: number }
	| { kind: 'zoom'; to: TourZoom }
	| { kind: 'harvest'; plot: number }
	| { kind: 'plant'; plot: number }
	| { kind: 'sell' }
	| { kind: 'feed' };

export interface TourStep {
	atMs: number;
	action: TourAction;
}

export const TOUR_PLOTS = 6;
export const TOUR_SETTLE_MS = 2000;
export const TOUR_MS = 24_000;

const PLOT_GAP_MS = 400;

function eachPlot(kind: 'harvest' | 'plant', startMs: number): TourStep[] {
	return Array.from({ length: TOUR_PLOTS }, (_, plot) => ({
		atMs: startMs + plot * PLOT_GAP_MS,
		action: { kind, plot }
	}));
}

export const TOUR_STEPS: readonly TourStep[] = [
	{ atMs: 0, action: { kind: 'pan', x: -0.6, z: -0.6 } },
	{ atMs: 1500, action: { kind: 'pan', x: 0.6, z: -0.6 } },
	{ atMs: 3000, action: { kind: 'pan', x: 0.6, z: 0.6 } },
	{ atMs: 4500, action: { kind: 'pan', x: -0.6, z: 0.6 } },
	{ atMs: 6000, action: { kind: 'pan', x: 0, z: 0 } },
	{ atMs: 7000, action: { kind: 'zoom', to: 'in' } },
	{ atMs: 9000, action: { kind: 'zoom', to: 'out' } },
	{ atMs: 11_000, action: { kind: 'zoom', to: 'home' } },
	...eachPlot('harvest', 12_500),
	{ atMs: 15_500, action: { kind: 'sell' } },
	{ atMs: 16_500, action: { kind: 'feed' } },
	{ atMs: 17_500, action: { kind: 'pan', x: 0.4, z: 0.2 } },
	{ atMs: 17_500, action: { kind: 'zoom', to: 'in' } },
	...eachPlot('plant', 19_000),
	{ atMs: 22_000, action: { kind: 'pan', x: 0, z: 0 } },
	{ atMs: 22_000, action: { kind: 'zoom', to: 'home' } }
];

export function dueSteps(steps: readonly TourStep[], fromMs: number, toMs: number): TourStep[] {
	return steps.filter((step) => step.atMs >= fromMs && step.atMs < toMs);
}

// --- Record ---
export interface TourResult {
	frames: number;
	lateShare: number;
	cpuMeanMs: number;
	cpuPeakMs: number;
	held: boolean;
}

export class TourRecord {
	#frames = 0;
	#late = 0;
	#cpuSum = 0;
	#cpuPeak = 0;

	get result(): TourResult {
		const lateShare = this.#frames === 0 ? 0 : this.#late / this.#frames;
		return {
			frames: this.#frames,
			lateShare,
			cpuMeanMs: this.#frames === 0 ? 0 : this.#cpuSum / this.#frames,
			cpuPeakMs: this.#cpuPeak,
			held: this.#frames > 0 && holdsDisplayRate(lateShare)
		};
	}

	push(late: boolean, cpuMs: number): void {
		this.#frames++;
		if (late) this.#late++;
		this.#cpuSum += cpuMs;
		this.#cpuPeak = Math.max(this.#cpuPeak, cpuMs);
	}

	reset(): void {
		this.#frames = 0;
		this.#late = 0;
		this.#cpuSum = 0;
		this.#cpuPeak = 0;
	}
}
