<script lang="ts">
	import { Canvas, T } from '@threlte/core';
	import { NoToneMapping, PCFShadowMap } from 'three';
	import { island } from '#lib/content/island.ts';
	import { gridBounds } from '#lib/core/grid.ts';
	import { quality } from '#lib/quality/quality.svelte.ts';
	import { session } from '#lib/session/session.svelte.ts';
	import Atlas from './Atlas.svelte';
	import CameraRig from './CameraRig.svelte';
	import Dressing from './Dressing.svelte';
	import Farm from './Farm.svelte';
	import Island from './Island.svelte';
	import Lights from './Lights.svelte';
	import { palette } from './palette.ts';
	import Particles from './Particles.svelte';
	import Quality from './Quality.svelte';

	let { onstall, onshop }: { onstall: () => void; onshop: () => void } = $props();

	const bounds = gridBounds(island);
</script>

<Canvas
	renderMode="on-demand"
	dpr={[1, quality.settings.maxPixelRatio]}
	shadows={PCFShadowMap}
	toneMapping={NoToneMapping}
>
	<Quality />
	<Atlas />
	<T.Color attach="background" args={[palette.water]} />
	<CameraRig {bounds} />
	<Lights staticShadows />
	<Island grid={island} />
	<Dressing />
	<Particles {bounds} />
	{#if session.status === 'playing' && session.state !== null}
		<Farm {onstall} {onshop} />
	{/if}
</Canvas>
