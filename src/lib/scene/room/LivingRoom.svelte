<script lang="ts">
	import { onDestroy } from 'svelte';
	import { T, useTask, useThrelte } from '@threlte/core';
	import { interactivity, type IntersectionEvent } from '@threlte/extras';
	import { DoubleSide, Group, MeshLambertMaterial } from 'three';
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
		buildTree,
		buildTunnel,
		ROOM_HALF
	} from './furniture.ts';
	import { hideAndSeek } from '#lib/session/seek.svelte.ts';
	import { palette } from '../palette.ts';
	import { isShaking, PIVOTS, room as hiding, stepShakes, tiltOf } from './hiding.ts';
	import Laser from './Laser.svelte';
	import type { Triple } from './shapes.ts';
	import { requestRoom } from './requests.ts';
	import { cat, CAT_TARGET } from './toys.ts';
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
		{ id: 'bowl', geometry: buildBowls(), material },
		{ id: 'tunnel', geometry: tunnel.cloth, material: clothMaterial },
		{ id: 'tunnel', geometry: tunnel.trim, material },
		{ id: 'tree', geometry: buildTree(), material }
	];
	const carton = { open: buildCarton(), shut: buildCarton(true) };
	let boxShut = $state(false);

	// --- Shaking furniture ---
	// Each piece turns around a point on the floor below it.
	const { invalidate, renderer } = useThrelte();
	const pivots = Object.entries(PIVOTS).map(([id, at]) => {
		const group = new Group();
		group.position.set(...at);
		return { id, group };
	});

	function pivotOf(id: string): Group {
		const pivot = pivots.find((entry) => entry.id === id);
		if (pivot === undefined) throw new Error(`No pivot for ${id}`);
		return pivot.group;
	}

	function offsetOf(id: string): Triple {
		const { x, y, z } = pivotOf(id).position;
		return [-x, -y, -z];
	}

	useTask(
		(delta) => {
			if (boxShut !== hiding.boxShut) {
				boxShut = hiding.boxShut;
				renderer.shadowMap.needsUpdate = true;
				invalidate();
			}
			if (!isShaking()) return;
			stepShakes(delta);
			for (const { id, group } of pivots) {
				const tilt = tiltOf(id);
				group.rotation.set(tilt * 0.6, 0, tilt);
			}
			renderer.shadowMap.needsUpdate = true;
			invalidate();
		},
		{ autoInvalidate: false }
	);

	// Plain boxes take the taps. A test against the real shapes runs on every finger move, and it
	// goes through all their triangles.
	const targets: { id: string; at: Triple; size: Triple }[] = [
		{ id: 'sofa', at: [-0.6, 0.7, -3.2], size: [3.4, 1.4, 1.4] },
		{ id: 'tower', at: [2.05, 0.7, -2.5], size: [1.05, 1.4, 1.05] },
		{ id: 'tower', at: [3.15, 1.25, -3.15], size: [1.5, 2.5, 1.5] },
		{ id: 'box', at: [3, 0.38, 1], size: [1.9, 0.76, 1.9] },
		{ id: 'bowl', at: [-0.44, 0.15, 3.55], size: [1.62, 0.3, 0.82] },
		{ id: 'tunnel', at: [-3.2, 0.76, 1.5], size: [1.55, 1.55, 2.4] },
		{ id: 'tree', at: [-3.3, 1.2, -3.3], size: [1.35, 2.4, 1.35] }
	];

	function tapFurniture(event: IntersectionEvent<MouseEvent>, id: string) {
		// The tree is only of use in hide-and-seek.
		if (id === 'tree' && hideAndSeek.phase !== 'seeking') return;
		// She lies inside the box of the sofa or the tower. A tap on her must pass through to her.
		const onCat = event.intersections.some((hit) => hit.object.name === CAT_TARGET);
		if (onCat && cat.at === null) return;
		event.stopPropagation();
		requestRoom({ type: 'furniture', id });
	}

	function tapFloor(event: IntersectionEvent<MouseEvent>) {
		event.stopPropagation();
		requestRoom({ type: 'laser', x: event.point.x, z: event.point.z });
	}

	onDestroy(() => {
		for (const geometry of [
			...Object.values(still),
			...Object.values(carton),
			...usable.map((entry) => entry.geometry)
		]) {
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
	<T is={pivotOf(entry.id)} dispose={false}>
		<T.Mesh
			geometry={entry.geometry}
			material={entry.material}
			position={offsetOf(entry.id)}
			castShadow
			receiveShadow
			dispose={false}
		/>
	</T>
{/each}
<T is={pivotOf('box')} dispose={false}>
	<T.Mesh
		geometry={boxShut ? carton.shut : carton.open}
		{material}
		position={offsetOf('box')}
		castShadow
		receiveShadow
		dispose={false}
	/>
</T>
{#each targets as target (target.at.join())}
	<T.Mesh
		position={target.at}
		visible={false}
		onclick={(event: IntersectionEvent<MouseEvent>) => tapFurniture(event, target.id)}
	>
		<T.BoxGeometry args={target.size} />
		<T.MeshBasicMaterial />
	</T.Mesh>
{/each}
<Yarn {material} />
<Laser />
<Cat />
