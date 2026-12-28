<script lang="ts">
	import { onDestroy } from 'svelte';
	import { T, useThrelte } from '@threlte/core';
	import { useGltf, useMeshopt } from '@threlte/extras';
	import type { BufferGeometry } from 'three';
	import { models, type ModelId } from '#lib/assets/manifest.ts';
	import { buildings, dressing, type DressingPlacement } from '#lib/content/dressing.ts';
	import { island } from '#lib/content/island.ts';
	import { tileToWorld } from '#lib/core/grid.ts';
	import { atlasMaterial } from './atlas.ts';
	import { bakePlacements, flattenModel, type BakePlacement } from './dressing.ts';

	const { renderer, invalidate } = useThrelte();
	const meshoptDecoder = useMeshopt();

	// --- Placements ---
	function toWorld(placement: DressingPlacement): BakePlacement {
		const { x, z } = tileToWorld(island, placement);
		return {
			model: placement.model,
			x,
			y: (placement.y ?? 0) * island.tileSize,
			z,
			turn: placement.turn ?? 0,
			scale: placement.scale * island.tileSize
		};
	}

	const placements = [...buildings, ...dressing].filter((placement) => placement.model in models);
	const ids = [...new Set(placements.map((placement) => placement.model))] as ModelId[];

	// --- Models ---
	const loads = ids.map((id) => useGltf(`/${models[id].path}`, { meshoptDecoder }));

	let geometry = $state.raw<BufferGeometry>();
	let destroyed = false;

	Promise.all(loads)
		.then((gltfs) => {
			if (destroyed) return;
			const sources = new Map(ids.map((id, index) => [id, flattenModel(gltfs[index].scene)]));
			geometry = bakePlacements(sources, placements.map(toWorld));
			for (const source of sources.values()) source.dispose();
			renderer.shadowMap.needsUpdate = true;
			invalidate();
		})
		.catch(() => undefined);

	onDestroy(() => {
		destroyed = true;
		geometry?.dispose();
	});
</script>

{#if geometry}
	<T.Mesh {geometry} material={atlasMaterial} castShadow receiveShadow dispose={false} />
{/if}
