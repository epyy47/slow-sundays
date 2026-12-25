<script lang="ts">
	import { onMount } from 'svelte';
	import { messages } from '#lib/messages/en.ts';

	const SAMPLE_MS = 500;

	let fps = $state(0);

	onMount(() => {
		let frames = 0;
		let sampleStart = performance.now();
		let request = requestAnimationFrame(function tick(now) {
			frames++;
			const elapsed = now - sampleStart;
			if (elapsed >= SAMPLE_MS) {
				fps = Math.round((frames * 1000) / elapsed);
				frames = 0;
				sampleStart = now;
			}
			request = requestAnimationFrame(tick);
		});
		return () => cancelAnimationFrame(request);
	});
</script>

<output>{messages.fps(fps)}</output>

<style>
	output {
		position: fixed;
		top: calc(env(safe-area-inset-top) + 3.75rem);
		left: calc(env(safe-area-inset-left) + 0.5rem);
		padding: 0.25rem 0.6rem;
		border-radius: 999px;
		background: rgb(0 0 0 / 55%);
		color: white;
		font:
			600 0.875rem/1.4 ui-monospace,
			monospace;
		pointer-events: none;
	}
</style>
