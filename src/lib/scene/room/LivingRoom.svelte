<script lang="ts">
	import { onDestroy } from 'svelte';
	import { T } from '@threlte/core';
	import { interactivity, type IntersectionEvent } from '@threlte/extras';
	import { DoubleSide, MeshLambertMaterial } from 'three';
	import Cat from '../Cat.svelte';
	import ContactShade from './ContactShade.svelte';
	import {
		buildBowls,
		buildCarton,
		buildDecor,
		buildFloorShadow,
		buildShell,
		buildSofa,
		buildTower,
		buildTunnel,
		ROOM_HALF
	} from './furniture.ts';
	import { palette } from '../palette.ts';
	import Laser from './Laser.svelte';
	import { requestRoom } from './requests.ts';
	import Yarn from './Yarn.svelte';

	const CLICK_DISTANCE_PX = 8;

	interactivity({ clickDistanceThreshold: CLICK_DISTANCE_PX });

	// --- Shared resources ---
	const material = new MeshLambertMaterial({ vertexColors: true });
	const clothMaterial = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
	const tunnel = buildTunnel();
	const still = { shell: buildShell(), decor: buildDecor(), shadow: buildFloorShadow() };
	const usable = [
		{ id: 'sofa', geometry: buildSofa(), material },
		{ id: 'tower', geometry: buildTower(), material },
		{ id: 'box', geometry: buildCarton(), material },
		{ id: 'bowl', geometry: buildBowls(), material },
		{ id: 'tunnel', geometry: tunnel.cloth, material: clothMaterial },
		{ id: 'tunnel', geometry: tunnel.trim, material }
	];

	function tapFurniture(event: IntersectionEvent<MouseEvent>, id: string) {
		event.stopPropagation();
		requestRoom({ type: 'furniture', id });
	}

	function tapFloor(event: IntersectionEvent<MouseEvent>) {
		event.stopPropagation();
		requestRoom({ type: 'laser', x: event.point.x, z: event.point.z });
	}

	onDestroy(() => {
		for (const geometry of [...Object.values(still), ...usable.map((entry) => entry.geometry)]) {
			geometry.dispose();
		}
		material.dispose();
		clothMaterial.dispose();
	});
</script>

<!-- Shell -->
<T.Mesh geometry={still.shell} {material} castShadow receiveShadow dispose={false} />
<T.Mesh geometry={still.decor} {material} castShadow receiveShadow dispose={false} />
<T.Mesh geometry={still.shadow} position={[0.12, -1.25, 0.12]} dispose={false}>
	<T.MeshBasicMaterial color={palette.waterShade} />
</T.Mesh>
<ContactShade />

<!-- Floor taps -->
<T.Mesh rotation.x={-Math.PI / 2} position.y={0.01} visible={false} onclick={tapFloor}>
	<T.PlaneGeometry args={[ROOM_HALF * 2, ROOM_HALF * 2]} />
	<T.MeshBasicMaterial />
</T.Mesh>

<!-- Furniture -->
{#each usable as entry (entry.geometry.uuid)}
	<T.Mesh
		geometry={entry.geometry}
		material={entry.material}
		castShadow
		receiveShadow
		dispose={false}
		onclick={(event: IntersectionEvent<MouseEvent>) => tapFurniture(event, entry.id)}
	/>
{/each}
<Yarn {material} />
<Laser />
<Cat />
