<script lang="ts">
	import { T } from '@threlte/core';
	import type { IntersectionEvent } from '@threlte/extras';
	import { island } from '#lib/content/island.ts';
	import { stall } from '#lib/content/stall.ts';
	import { tileToWorld } from '#lib/core/grid.ts';
	import { palette } from './palette.ts';

	let { onstall }: { onstall: () => void } = $props();

	const COUNTER_HEIGHT = 0.45;
	const POST_HEIGHT = 0.95;
	const POST_X = 0.4;
	const POST_Z = -0.18;

	const position = tileToWorld(island, stall.tile);
	const size = island.tileSize;

	function tap(event: IntersectionEvent<MouseEvent>) {
		event.stopPropagation();
		onstall();
	}
</script>

<T.Group position.x={position.x} position.z={position.z} scale={size} onclick={tap}>
	<!-- Counter -->
	<T.Mesh position.y={COUNTER_HEIGHT / 2} castShadow receiveShadow>
		<T.BoxGeometry args={[0.9, COUNTER_HEIGHT, 0.5]} />
		<T.MeshLambertMaterial color={palette.stallWood} />
	</T.Mesh>

	<!-- Cloth -->
	<T.Mesh position.y={COUNTER_HEIGHT + 0.015} receiveShadow>
		<T.BoxGeometry args={[0.94, 0.03, 0.4]} />
		<T.MeshLambertMaterial color={palette.stallCloth} />
	</T.Mesh>

	<!-- Posts -->
	{#each [-POST_X, POST_X] as x (x)}
		<T.Mesh position={[x, POST_HEIGHT / 2, POST_Z]} castShadow>
			<T.BoxGeometry args={[0.06, POST_HEIGHT, 0.06]} />
			<T.MeshLambertMaterial color={palette.stallWood} />
		</T.Mesh>
	{/each}

	<!-- Awning -->
	<T.Mesh position={[0, POST_HEIGHT, 0]} rotation.x={0.18} castShadow>
		<T.BoxGeometry args={[1, 0.06, 0.72]} />
		<T.MeshLambertMaterial color={palette.stallAwning} />
	</T.Mesh>
</T.Group>
