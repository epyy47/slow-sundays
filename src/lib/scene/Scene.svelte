<script lang="ts">
	import { Canvas } from '@threlte/core';
	import { NoToneMapping, PCFShadowMap } from 'three';
	import { room } from '#lib/content/room.ts';
	import { gridBounds } from '#lib/core/grid.ts';
	import { quality } from '#lib/quality/quality.svelte.ts';
	import { session } from '#lib/session/session.svelte.ts';
	import Background from './Background.svelte';
	import CameraRig from './CameraRig.svelte';
	import Lights from './Lights.svelte';
	import { palette } from './palette.ts';
	import Particles from './Particles.svelte';
	import Quality from './Quality.svelte';
	import LivingRoom from './room/LivingRoom.svelte';

	const SHADOW_REACH = 7;
	// From the open side of the room and a little to the left, so that shadows fall where they show.
	const SUN: [number, number, number] = [2.5, 13, 11];
	const FIRST_VIEW = { width: 12.4, height: 11.6 };
	const FOCUS_Y = 0.9;

	const bounds = gridBounds(room);
</script>

<Canvas
	renderMode="on-demand"
	dpr={[1, quality.settings.maxPixelRatio]}
	shadows={PCFShadowMap}
	toneMapping={NoToneMapping}
>
	<Quality />
	<Background color={palette.water} />
	<CameraRig {bounds} fit={FIRST_VIEW} focusY={FOCUS_Y} />
	<Lights staticShadows reach={SHADOW_REACH} sunAt={SUN} bounce={palette.plaster} />
	<Particles />
	{#if session.status === 'playing' && session.state !== null}
		<LivingRoom />
	{/if}
</Canvas>
