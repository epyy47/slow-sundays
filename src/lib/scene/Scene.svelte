<script lang="ts">
	import { Canvas, T } from '@threlte/core';
	import { NoToneMapping, PCFShadowMap } from 'three';
	import { island } from '#lib/content/island.ts';
	import { gridBounds } from '#lib/core/grid.ts';
	import { quality } from '#lib/quality/quality.svelte.ts';
	import { session } from '#lib/session/session.svelte.ts';
	import CameraRig from './CameraRig.svelte';
	import Farm from './Farm.svelte';
	import Island from './Island.svelte';
	import Lights from './Lights.svelte';
	import { palette } from './palette.ts';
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
	<T.Color attach="background" args={[palette.water]} />
	<CameraRig {bounds} />
	<Lights />
	<Island grid={island} />
	{#if session.status === 'playing' && session.state !== null}
		<Farm {onstall} {onshop} />
	{/if}
</Canvas>
