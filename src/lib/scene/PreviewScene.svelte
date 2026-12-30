<script lang="ts">
	import { T } from '@threlte/core';
	import Background from './Background.svelte';
	import type { ModelId } from '#lib/assets/manifest.ts';
	import { island } from '#lib/content/island.ts';
	import { gridBounds } from '#lib/core/grid.ts';
	import Atlas from './Atlas.svelte';
	import CameraRig from './CameraRig.svelte';
	import Island from './Island.svelte';
	import Lights from './Lights.svelte';
	import ModelMesh from './ModelMesh.svelte';
	import { palette } from './palette.ts';

	interface Placement {
		id: ModelId;
		x: number;
		z: number;
		scale?: number;
		turn?: number;
	}

	const CROP_SCALE = 1.6;
	const KIT_SCALE = 1.8;
	const HALF_TURN = Math.PI;
	const QUARTER_TURN = Math.PI / 2;

	const bounds = gridBounds(island);

	const stages = ['1', '2', '3', '4', 'ripe'] as const;
	const crops = ['radish', 'carrot', 'pumpkin'] as const;

	const cropRows: Placement[] = crops.flatMap((crop, row) =>
		stages.map((stage, column) => ({
			id: `crop-${crop}-${stage}` as ModelId,
			x: -2.5 + column,
			z: -1 + row,
			scale: CROP_SCALE
		}))
	);

	const buildings: Placement[] = [
		{ id: 'stall', x: 3.5, z: -1.5, turn: -QUARTER_TURN },
		{ id: 'shop', x: 3.5, z: 1.5, turn: -QUARTER_TURN },
		{ id: 'house', x: -3.5, z: -4, turn: 0 },
		{ id: 'well', x: 0, z: -4 }
	];

	const fences: Placement[] = [
		...[-3.6, -1.8, 1.8, 3.6].map((x) => ({ id: 'fence', x, z: 5.5 }) satisfies Placement),
		{ id: 'fence-gate', x: 0, z: 5.5 }
	];

	const nature: Placement[] = [
		{ id: 'tree-a', x: -5, z: -5 },
		{ id: 'tree-b', x: -5, z: -2.5 },
		{ id: 'trees-small', x: 5, z: -5 },
		{ id: 'tree-a', x: 5, z: 4.5 },
		{ id: 'tree-b', x: -5, z: 4.5 },
		{ id: 'rock-a', x: -4.5, z: 1 },
		{ id: 'rock-b', x: -4, z: 2 },
		{ id: 'rock-c', x: 5, z: 0 },
		{ id: 'rock-d', x: 2, z: -5 },
		{ id: 'rock-e', x: -2, z: -5.2 },
		{ id: 'bush-berries-ripe', x: -5, z: 0, scale: 0.5 },
		{ id: 'bush-berries-harvested', x: 5, z: 2.5, scale: 0.5 },
		{ id: 'flowers-ripe', x: -1.5, z: 4, scale: CROP_SCALE },
		{ id: 'flower-4', x: 1.5, z: 4, scale: CROP_SCALE },
		{ id: 'grass-4', x: -3, z: 3.5, scale: CROP_SCALE },
		{ id: 'grass-3', x: 3, z: 4, scale: CROP_SCALE }
	];

	const props: Placement[] = [
		{ id: 'barrel', x: 2.2, z: -2.6 },
		{ id: 'crate', x: 2.2, z: -0.4 },
		{ id: 'crate-open', x: 2.4, z: 0.3 },
		{ id: 'sack', x: 2.3, z: 2.6 },
		{ id: 'wheelbarrow', x: -3.5, z: 0, turn: HALF_TURN },
		{ id: 'bucket', x: 0.8, z: -3.6 },
		{ id: 'crop-pumpkin-harvested', x: 2.6, z: -1.6, scale: CROP_SCALE }
	];

	const placements = [...cropRows, ...buildings, ...fences, ...nature, ...props].map(
		(placement) => ({
			...placement,
			scale: placement.scale ?? KIT_SCALE
		})
	);
</script>

<Background color={palette.water} />
<CameraRig {bounds} />
<Lights />
<Island grid={island} />

<Atlas />

{#each placements as placement, index (index)}
	<T.Group
		position.x={placement.x}
		position.z={placement.z}
		rotation.y={placement.turn ?? 0}
		scale={placement.scale}
	>
		<ModelMesh id={placement.id} castShadow receiveShadow />
	</T.Group>
{/each}
