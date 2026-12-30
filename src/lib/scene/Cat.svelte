<script lang="ts">
	import { onDestroy, type ComponentProps } from 'svelte';
	import { useGltf, useMeshopt } from '@threlte/extras';
	import { buildCatGeometry, CAT_MODEL_PATH, type CatGeometry } from './cat/geometry.ts';
	import CatActor from './CatActor.svelte';

	let props: Omit<ComponentProps<typeof CatActor>, 'geometry'> = $props();

	const gltf = useGltf(CAT_MODEL_PATH, { meshoptDecoder: useMeshopt() });

	let geometry = $state.raw<CatGeometry>();

	$effect(() => {
		if ($gltf !== undefined && geometry === undefined) geometry = buildCatGeometry($gltf.scene);
	});

	onDestroy(() => geometry?.dispose());
</script>

{#if geometry}
	<CatActor {geometry} {...props} />
{/if}
