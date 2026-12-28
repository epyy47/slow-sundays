<script lang="ts">
	import { T } from '@threlte/core';
	import type { IntersectionEvent } from '@threlte/extras';
	import { shopBuilding } from '#lib/content/dressing.ts';
	import { island } from '#lib/content/island.ts';
	import { tileToWorld } from '#lib/core/grid.ts';

	let { onshop }: { onshop: () => void } = $props();

	// --- Hit box ---
	const HIT_WIDTH = 0.8;
	const HIT_HEIGHT = 0.93;
	const HIT_DEPTH = 0.86;

	const position = tileToWorld(island, shopBuilding);
	const size = island.tileSize * shopBuilding.scale;

	function tap(event: IntersectionEvent<MouseEvent>) {
		event.stopPropagation();
		onshop();
	}
</script>

<T.Mesh
	position={[position.x, (HIT_HEIGHT / 2) * size, position.z]}
	rotation.y={shopBuilding.turn ?? 0}
	scale={size}
	visible={false}
	onclick={tap}
>
	<T.BoxGeometry args={[HIT_WIDTH, HIT_HEIGHT, HIT_DEPTH]} />
	<T.MeshBasicMaterial />
</T.Mesh>
