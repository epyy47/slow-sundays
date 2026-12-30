<script lang="ts">
	import { onMount } from 'svelte';
	import { Canvas } from '@threlte/core';
	import { NoToneMapping, PCFShadowMap } from 'three';
	import CatPreviewScene from '#lib/scene/CatPreviewScene.svelte';

	const VIEWS = ['game', 'near', 'close', 'front'] as const;

	const COATS = ['ginger', 'tabby'] as const;

	let coat = $state<(typeof COATS)[number]>();
	let view = $state<(typeof VIEWS)[number]>('near');

	onMount(() => {
		const query = new URLSearchParams(window.location.search);
		view = VIEWS.find((name) => name === query.get('view')) ?? 'near';
		coat = COATS.find((name) => name === query.get('coat')) ?? 'tabby';
	});
</script>

<main>
	<Canvas dpr={[1, 2]} shadows={PCFShadowMap} toneMapping={NoToneMapping}>
		{#if coat}<CatPreviewScene {view} {coat} />{/if}
	</Canvas>
</main>

<style>
	main {
		position: fixed;
		inset: 0;
		touch-action: none;
	}
</style>
