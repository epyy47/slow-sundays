<script lang="ts">
	import { T, useThrelte } from '@threlte/core';
	import type { DirectionalLight } from 'three';
	import { quality } from '#lib/quality/quality.svelte.ts';
	import { palette } from './palette.ts';

	const { invalidate } = useThrelte();

	let sun = $state.raw<DirectionalLight>();

	const shadowMapSize = $derived(quality.settings.shadowMapSize);

	// --- Shadow map per tier ---
	$effect(() => {
		if (sun === undefined) return;
		const { shadow } = sun;
		sun.castShadow = shadowMapSize > 0;
		if (shadowMapSize > 0) {
			shadow.mapSize.set(shadowMapSize, shadowMapSize);
		} else if (shadow.map !== null) {
			shadow.map.depthTexture?.dispose();
			shadow.map.dispose();
			shadow.map = null;
		}
		invalidate();
	});
</script>

<T.HemisphereLight args={[palette.sky, palette.ground, 1.6]} />

<T.DirectionalLight
	bind:ref={sun}
	position={[10, 18, 6]}
	color={palette.sun}
	intensity={2.2}
	shadow.camera.left={-12}
	shadow.camera.right={12}
	shadow.camera.top={12}
	shadow.camera.bottom={-12}
	shadow.camera.near={1}
	shadow.camera.far={45}
	shadow.normalBias={0.04}
/>
