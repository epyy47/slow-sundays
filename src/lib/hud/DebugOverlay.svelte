<script lang="ts">
	import { onMount } from 'svelte';
	import { messages } from '#lib/messages/en.ts';
	import { quality } from '#lib/quality/quality.svelte.ts';

	const DOWNLOAD_MS = 2000;
	const BYTES_PER_MB = 1_000_000;

	let downloadMb = $state<number | null>(null);
	let devicePixelRatio = $state(1);

	function measureDownload(): number | null {
		const entries = [
			...performance.getEntriesByType('navigation'),
			...performance.getEntriesByType('resource')
		] as PerformanceResourceTiming[];
		let bytes = 0;
		for (const entry of entries) {
			if (typeof entry.encodedBodySize !== 'number') return null;
			bytes += entry.encodedBodySize;
		}
		return bytes > 0 ? bytes / BYTES_PER_MB : null;
	}

	onMount(() => {
		const refresh = () => {
			downloadMb = measureDownload();
			devicePixelRatio = window.devicePixelRatio;
		};
		refresh();
		const timer = setInterval(refresh, DOWNLOAD_MS);
		return () => clearInterval(timer);
	});

	const lines = $derived.by(() => {
		const { stats } = quality;
		const rows = [
			messages.debug.fps(stats.fps, stats.displayHz),
			messages.debug.cpu(stats.cpuMs, stats.passes),
			messages.debug.gpu(stats.gpuTimer ? stats.gpuMs : null),
			messages.debug.draws(stats.calls, stats.triangles),
			messages.debug.shadowMaps(stats.shadowMaps, quality.settings.shadowMapSize),
			messages.debug.tier(quality.tier, quality.forced),
			messages.debug.pixelRatio(stats.pixelRatio, devicePixelRatio),
			messages.debug.load(stats.passes, stats.bestPasses, stats.searching),
			messages.debug.download(downloadMb)
		];
		if (quality.tourPhase !== 'off')
			rows.push(messages.debug.tour(quality.tourPhase, quality.tourResult));
		return rows;
	});
</script>

<div class="debug" aria-hidden="true">
	{#each lines as line, index (index)}
		<div>{line}</div>
	{/each}
</div>

<style>
	.debug {
		position: fixed;
		top: calc(env(safe-area-inset-top) + 3.75rem);
		left: calc(env(safe-area-inset-left) + 0.5rem);
		padding: 0.3rem 0.5rem;
		border-radius: 0.4rem;
		background: rgb(0 0 0 / 55%);
		color: white;
		font:
			600 0.6875rem/1.35 ui-monospace,
			monospace;
		white-space: nowrap;
		pointer-events: none;
	}
</style>
