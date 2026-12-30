<script lang="ts">
	import { onDestroy, untrack, type ComponentProps } from 'svelte';
	import { useGltf, useMeshopt } from '@threlte/extras';
	import { pets } from '#lib/content/pets.ts';
	import {
		buildCatGeometry,
		CAT_MODEL_PATHS,
		type CatGeometry,
		type Coat
	} from './cat/geometry.ts';
	import CatActor from './CatActor.svelte';

	interface Props extends Omit<ComponentProps<typeof CatActor>, 'geometry'> {
		coat?: Coat;
	}

	let { coat = pets[0].coat, ...props }: Props = $props();

	const gltf = useGltf(
		untrack(() => CAT_MODEL_PATHS[coat]),
		{ meshoptDecoder: useMeshopt() }
	);

	let geometry = $state.raw<CatGeometry>();

	$effect(() => {
		if ($gltf !== undefined && geometry === undefined)
			geometry = buildCatGeometry($gltf.scene, coat);
	});

	onDestroy(() => geometry?.dispose());
</script>

{#if geometry}
	<CatActor {geometry} {...props} />
{/if}
