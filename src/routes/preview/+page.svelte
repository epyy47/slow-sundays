<script lang="ts">
	import { Canvas } from '@threlte/core';
	import { NoToneMapping, PCFShadowMap } from 'three';
	import PreviewScene from '#lib/scene/PreviewScene.svelte';
</script>

<main>
	<Canvas dpr={[1, 2]} shadows={PCFShadowMap} toneMapping={NoToneMapping}>
		<PreviewScene />
	</Canvas>
</main>

<style>
	main {
		position: fixed;
		inset: 0;
		touch-action: none;
	}
</style>
