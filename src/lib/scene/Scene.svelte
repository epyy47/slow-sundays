<script lang="ts">
	import { Canvas, T } from '@threlte/core';
	import { NoToneMapping, PCFShadowMap } from 'three';
	import { island } from '#lib/content/island.ts';
	import { gridBounds } from '#lib/core/grid.ts';
	import { session } from '#lib/session/session.svelte.ts';
	import CameraRig from './CameraRig.svelte';
	import Farm from './Farm.svelte';
	import Island from './Island.svelte';
	import Lights from './Lights.svelte';
	import { palette } from './palette.ts';

	let { onstall, onshop }: { onstall: () => void; onshop: () => void } = $props();

	const bounds = gridBounds(island);
</script>

<Canvas renderMode="on-demand" dpr={[1, 2]} shadows={PCFShadowMap} toneMapping={NoToneMapping}>
	<T.Color attach="background" args={[palette.water]} />
	<CameraRig {bounds} />
	<Lights />
	<Island grid={island} />
	{#if session.status === 'playing' && session.state !== null}
		<Farm {onstall} {onshop} />
	{/if}
</Canvas>
