<script lang="ts">
	import { onMount } from 'svelte';
	import { Canvas } from '@threlte/core';
	import { NoToneMapping, PCFShadowMap } from 'three';
	import CatPreviewScene from '#lib/scene/CatPreviewScene.svelte';

	const VIEWS = ['game', 'near', 'close', 'front'] as const;

	let view = $state<(typeof VIEWS)[number]>('near');

	onMount(() => {
		const requested = new URLSearchParams(window.location.search).get('view');
		view = VIEWS.find((name) => name === requested) ?? 'near';
	});
</script>

<main>
	<Canvas dpr={[1, 2]} shadows={PCFShadowMap} toneMapping={NoToneMapping}>
		<CatPreviewScene {view} />
	</Canvas>
</main>

<style>
	main {
		position: fixed;
		inset: 0;
		touch-action: none;
	}
</style>
