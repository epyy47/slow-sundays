import { TierController } from './controller.ts';
import type { QualityFlags } from './flags.ts';
import { ambientDensity, motionProfile } from './motion.ts';
import { DEFAULT_TIER, tierSettings, type Tier } from './tiers.ts';

export interface DebugStats {
	fps: number;
	displayHz: number | null;
	cpuMs: number | null;
	gpuMs: number | null;
	gpuTimer: boolean;
	calls: number;
	triangles: number;
	shadowMaps: number;
	pixelRatio: number;
	passes: number;
	bestPasses: number | null;
	searching: boolean;
}

const EMPTY_STATS: DebugStats = {
	fps: 0,
	displayHz: null,
	cpuMs: null,
	gpuMs: null,
	gpuTimer: false,
	calls: 0,
	triangles: 0,
	shadowMaps: 0,
	pixelRatio: 1,
	passes: 1,
	bestPasses: null,
	searching: false
};

class Quality {
	#controller = new TierController();

	tier = $state<Tier>(DEFAULT_TIER);
	forced = $state(false);
	reducedMotion = $state(false);
	debug = $state(false);
	load = $state<number | 'auto'>(1);
	stats = $state.raw<DebugStats>(EMPTY_STATS);

	settings = $derived(tierSettings[this.tier]);
	motion = $derived(motionProfile(this.reducedMotion));
	effectsDensity = $derived(ambientDensity(this.settings.effectsDensity, this.motion));

	get displayIntervalMs(): number | null {
		return this.#controller.displayIntervalMs;
	}

	configure(flags: QualityFlags): void {
		this.debug = flags.debug;
		this.load = flags.load;
		this.#controller.force(flags.tier ?? (flags.load === 'auto' ? DEFAULT_TIER : null));
		this.#sync();
	}

	frame(intervalMs: number, rendered: boolean): void {
		this.#controller.frame(intervalMs, rendered);
		this.#sync();
	}

	interrupt(): void {
		this.#controller.interrupt();
	}

	setReducedMotion(reduced: boolean): void {
		this.reducedMotion = reduced;
	}

	report(stats: DebugStats): void {
		this.stats = stats;
	}

	#sync(): void {
		const tier = this.#controller.tier;
		const forced = this.#controller.forced;
		if (tier !== this.tier) this.tier = tier;
		if (forced !== this.forced) this.forced = forced;
	}
}

export const quality = new Quality();
