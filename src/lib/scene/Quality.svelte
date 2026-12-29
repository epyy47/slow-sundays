<script lang="ts">
	import { useTask, useThrelte } from '@threlte/core';
	import type { Light } from 'three';
	import { MAX_INTERVAL_MS, isLate } from '#lib/quality/controller.ts';
	import { quality } from '#lib/quality/quality.svelte.ts';
	import {
		LoadTrial,
		RollingAverage,
		advanceLoadSearch,
		fpsFromInterval,
		holdsDisplayRate,
		startLoadSearch,
		type LoadSearch
	} from '#lib/quality/stats.ts';
	import { createGpuTimer, type GpuTimer } from './gpuTimer.ts';

	const CALIBRATION_MAX_FRAMES = 90;
	const AVERAGE_FRAMES = 60;
	const STATS_MS = 500;
	const DELTA_CLAMP_S = 0.1;

	const {
		renderer,
		scene,
		camera,
		size,
		scheduler,
		mainStage,
		renderStage,
		autoRender,
		renderMode,
		invalidate
	} = useThrelte();

	// --- Frame state ---
	const intervals = new RollingAverage(AVERAGE_FRAMES);
	const cpu = new RollingAverage(AVERAGE_FRAMES);
	const trial = new LoadTrial();
	let last: number | null = null;
	let frameStart = 0;
	let renderedLast = false;
	let lateLast = false;
	let renderPending = false;
	let calibrationFrames = 0;
	let statsAt = 0;

	// --- Load multiplier ---
	let passes = 1;
	let bestPasses: number | null = null;
	let search: LoadSearch | null = null;
	let trialTier = quality.tier;

	const loadActive = $derived(quality.load !== 1);

	$effect(() => {
		const load = quality.load;
		search = load === 'auto' ? startLoadSearch() : null;
		passes = load === 'auto' ? 1 : load;
		bestPasses = null;
		trial.reset();
	});

	// --- GPU timer ---
	let gpu: GpuTimer | null = null;

	$effect(() => {
		if (!quality.debug) return;
		const timer = createGpuTimer(renderer.getContext());
		gpu = timer;
		return () => {
			timer?.dispose();
			gpu = null;
		};
	});

	// --- Renderer setup ---
	$effect(() => {
		const before = autoRender.current;
		autoRender.set(false);
		return () => autoRender.set(before);
	});

	$effect(() => {
		const before = renderer.info.autoReset;
		renderer.info.autoReset = false;
		return () => {
			renderer.info.autoReset = before;
		};
	});

	$effect(() => {
		if (!loadActive && quality.tourPhase === 'off') return;
		const before = renderMode.current;
		renderMode.set('always');
		return () => renderMode.set(before);
	});

	$effect(() => {
		const onvisibility = () => {
			last = null;
			quality.interrupt();
		};
		document.addEventListener('visibilitychange', onvisibility);
		return () => document.removeEventListener('visibilitychange', onvisibility);
	});

	// --- Frame timing ---
	const beginKey = Symbol('quality-begin-stage');
	const beginStage = scheduler.createStage(beginKey, { before: mainStage });

	$effect(() => {
		return () => scheduler.removeStage(beginKey);
	});

	function measureLoad(intervalMs: number): void {
		const display = quality.displayIntervalMs;
		if (display === null) return;
		if (quality.tier !== trialTier) {
			trialTier = quality.tier;
			trial.reset();
		}
		const share = trial.push(isLate(intervalMs, display));
		if (share === null) return;
		if (search === null) {
			bestPasses = holdsDisplayRate(share) ? passes : 0;
			return;
		}
		search = advanceLoadSearch(search, share);
		passes = search.current;
		bestPasses = search.best;
	}

	useTask(
		(delta) => {
			const now = performance.now();
			if (last !== null) {
				const intervalMs = delta < DELTA_CLAMP_S ? delta * 1000 : now - last;
				if (intervalMs <= MAX_INTERVAL_MS) intervals.push(intervalMs);
				quality.frame(intervalMs, renderedLast);
				const display = quality.displayIntervalMs;
				lateLast = renderedLast && display !== null && isLate(intervalMs, display);
				if (loadActive && renderedLast && intervalMs <= MAX_INTERVAL_MS) measureLoad(intervalMs);
			}
			last = now;
			frameStart = now;
			renderedLast = false;
			if (renderPending) invalidate();
		},
		{ stage: beginStage, autoInvalidate: false }
	);

	// --- Render ---
	function calibrating(): boolean {
		return quality.displayIntervalMs === null && calibrationFrames < CALIBRATION_MAX_FRAMES;
	}

	function countShadowMaps(): number {
		if (!renderer.shadowMap.enabled) return 0;
		let count = 0;
		scene.traverse((object) => {
			if ((object as Light).isLight && object.castShadow) count++;
		});
		return count;
	}

	function report(now: number): void {
		if (now - statsAt < STATS_MS) return;
		statsAt = now;
		const display = quality.displayIntervalMs;
		quality.report({
			fps: fpsFromInterval(intervals.mean),
			displayHz: display === null ? null : Math.round(1000 / display),
			cpuMs: cpu.mean,
			gpuMs: gpu?.poll() ?? null,
			gpuTimer: gpu !== null,
			calls: renderer.info.render.calls,
			triangles: renderer.info.render.triangles,
			shadowMaps: countShadowMaps(),
			pixelRatio: renderer.getPixelRatio(),
			passes,
			bestPasses,
			searching: search !== null && !search.done
		});
	}

	useTask(
		() => {
			const { width, height } = size.current;
			if (!(width > 0 && height > 0)) return;
			if (calibrating()) {
				calibrationFrames++;
				renderPending = true;
				return;
			}
			renderPending = false;
			gpu?.begin();
			for (let pass = 0; pass < passes; pass++) {
				renderer.info.reset();
				renderer.render(scene, camera.current);
			}
			gpu?.end();
			renderedLast = true;
			const now = performance.now();
			cpu.push(now - frameStart);
			if (quality.tourPhase === 'running') quality.tourFrame(lateLast, now - frameStart);
			if (quality.debug) report(now);
		},
		{ stage: renderStage, autoInvalidate: false }
	);
</script>
