<script lang="ts">
	import { T, useThrelte } from '@threlte/core';
	import type { DirectionalLight } from 'three';
	import { quality } from '#lib/quality/quality.svelte.ts';
	import { palette } from './palette.ts';

	interface Props {
		staticShadows?: boolean;
		reach?: number;
		sunAt?: [number, number, number];
		// Light bounced up from the floor.
		bounce?: string;
	}

	let {
		staticShadows = false,
		reach = 12,
		sunAt = [-6, 18, 8],
		bounce = palette.ground
	}: Props = $props();

	const { renderer, invalidate } = useThrelte();

	let sun = $state.raw<DirectionalLight>();

	const shadowMapSize = $derived(
		Math.min(quality.settings.shadowMapSize, renderer.capabilities.maxTextureSize)
	);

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
		renderer.shadowMap.autoUpdate = !staticShadows;
		renderer.shadowMap.needsUpdate = true;
		invalidate();
	});
</script>

<T.HemisphereLight args={[palette.sky, bounce, 1.6]} />

<T.DirectionalLight
	bind:ref={sun}
	position={sunAt}
	color={palette.sun}
	intensity={2.45}
	shadow.camera.left={-reach}
	shadow.camera.right={reach}
	shadow.camera.top={reach}
	shadow.camera.bottom={-reach}
	shadow.camera.near={1}
	shadow.camera.far={45}
	shadow.normalBias={0.02}
	shadow.radius={1.5}
/>
