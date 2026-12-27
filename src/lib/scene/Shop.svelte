<script lang="ts">
	import { T } from '@threlte/core';
	import type { IntersectionEvent } from '@threlte/extras';
	import { island } from '#lib/content/island.ts';
	import { shop } from '#lib/content/shop.ts';
	import { tileToWorld } from '#lib/core/grid.ts';
	import { palette } from './palette.ts';

	let { onshop }: { onshop: () => void } = $props();

	const WALL_WIDTH = 0.8;
	const WALL_HEIGHT = 0.5;
	const WALL_DEPTH = 0.7;
	const ROOF_RADIUS = 0.6;
	const ROOF_HEIGHT = 0.42;
	const ROOF_SIDES = 4;
	const ROOF_TURN = Math.PI / 4;
	const DOOR_WIDTH = 0.22;
	const DOOR_HEIGHT = 0.34;
	const DOOR_DEPTH = 0.04;
	const SIGN_RADIUS = 0.13;
	const SIGN_DEPTH = 0.04;
	const SIGN_SEGMENTS = 16;
	const SIGN_X = 0.24;
	const SIGN_Y = 0.3;
	const SIGN_TURN = Math.PI / 2;

	const position = tileToWorld(island, shop.tile);
	const size = island.tileSize;

	function tap(event: IntersectionEvent<MouseEvent>) {
		event.stopPropagation();
		onshop();
	}
</script>

<T.Group position.x={position.x} position.z={position.z} scale={size} onclick={tap}>
	<!-- Walls -->
	<T.Mesh position.y={WALL_HEIGHT / 2} castShadow receiveShadow>
		<T.BoxGeometry args={[WALL_WIDTH, WALL_HEIGHT, WALL_DEPTH]} />
		<T.MeshLambertMaterial color={palette.shopWall} />
	</T.Mesh>

	<!-- Roof -->
	<T.Mesh position.y={WALL_HEIGHT + ROOF_HEIGHT / 2} rotation.y={ROOF_TURN} castShadow>
		<T.ConeGeometry args={[ROOF_RADIUS, ROOF_HEIGHT, ROOF_SIDES]} />
		<T.MeshLambertMaterial color={palette.shopRoof} />
	</T.Mesh>

	<!-- Door -->
	<T.Mesh position={[-DOOR_WIDTH / 2, DOOR_HEIGHT / 2, WALL_DEPTH / 2]}>
		<T.BoxGeometry args={[DOOR_WIDTH, DOOR_HEIGHT, DOOR_DEPTH]} />
		<T.MeshLambertMaterial color={palette.shopDoor} />
	</T.Mesh>

	<!-- Sign -->
	<T.Mesh
		position={[SIGN_X, SIGN_Y, WALL_DEPTH / 2 + SIGN_DEPTH / 2]}
		rotation.x={SIGN_TURN}
		castShadow
	>
		<T.CylinderGeometry args={[SIGN_RADIUS, SIGN_RADIUS, SIGN_DEPTH, SIGN_SEGMENTS]} />
		<T.MeshLambertMaterial color={palette.shopSign} />
	</T.Mesh>
</T.Group>
