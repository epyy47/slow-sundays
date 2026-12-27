<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { T, useTask } from '@threlte/core';
	import type { IntersectionEvent } from '@threlte/extras';
	import {
		BoxGeometry,
		ConeGeometry,
		CylinderGeometry,
		DoubleSide,
		MeshBasicMaterial,
		MeshLambertMaterial,
		Shape,
		ShapeGeometry,
		SphereGeometry
	} from 'three';
	import { island } from '#lib/content/island.ts';
	import { pets } from '#lib/content/pets.ts';
	import { plots } from '#lib/content/plots.ts';
	import { shop } from '#lib/content/shop.ts';
	import { stall } from '#lib/content/stall.ts';
	import { tileToWorld, type Tile } from '#lib/core/grid.ts';
	import { session } from '#lib/session/session.svelte.ts';
	import { palette } from './palette.ts';

	type Mode = 'walk' | 'sit' | 'sleep';
	type Triple = [number, number, number];

	interface Pose {
		body: { position: Triple; scale: Triple };
		head: Triple;
		tail: { position: Triple; rotation: Triple };
		frontLegs: boolean;
		backLegs: boolean;
	}

	// --- Behaviour ---
	const ROAM_TILES = 2;
	const WALK_SPEED = 0.6;
	const PATH_STEP = 0.25;
	const SIT_MIN_MS = 4000;
	const SIT_MAX_MS = 8000;
	const SLEEP_MIN_MS = 10_000;
	const SLEEP_MAX_MS = 20_000;
	const SLEEP_CHANCE = 0.3;
	const HOP_SPEED = 14;
	const HOP_HEIGHT = 0.012;

	// --- Model ---
	const HEAD_RADIUS = 0.085;
	const EAR_RADIUS = 0.035;
	const EAR_HEIGHT = 0.06;
	const EAR_SIDES = 4;
	const EAR_X = 0.05;
	const EAR_Y = 0.075;
	const TAIL_SCALE: Triple = [0.045, 0.045, 0.1];
	const LEG_RADIUS = 0.028;
	const LEG_HEIGHT = 0.05;
	const LEG_X = 0.06;
	const LEG_Z = 0.09;
	const MODEL_SCALE = 1.8;
	const HIT_WIDTH = 0.95;
	const HIT_HEIGHT = 0.6;

	const POSES: Record<Mode, Pose> = {
		walk: {
			body: { position: [0, 0.11, 0], scale: [0.11, 0.09, 0.15] },
			head: [0, 0.17, 0.17],
			tail: { position: [0, 0.19, -0.19], rotation: [0.8, 0, 0] },
			frontLegs: true,
			backLegs: true
		},
		sit: {
			body: { position: [0, 0.12, -0.03], scale: [0.11, 0.12, 0.11] },
			head: [0, 0.26, 0.04],
			tail: { position: [0.1, 0.045, -0.08], rotation: [0, 1.1, 0] },
			frontLegs: true,
			backLegs: false
		},
		sleep: {
			body: { position: [0, 0.06, 0], scale: [0.14, 0.06, 0.15] },
			head: [0.05, 0.07, 0.14],
			tail: { position: [0.13, 0.045, 0], rotation: [0, 0.25, 0] },
			frontLegs: false,
			backLegs: false
		}
	};

	const LEGS = [
		{ id: 'front-left', x: -LEG_X, z: LEG_Z, front: true },
		{ id: 'front-right', x: LEG_X, z: LEG_Z, front: true },
		{ id: 'back-left', x: -LEG_X, z: -LEG_Z, front: false },
		{ id: 'back-right', x: LEG_X, z: -LEG_Z, front: false }
	];

	// --- Heart ---
	const HEART_MS = 1000;
	const HEART_SIZE = 0.22;
	const HEART_Y = 0.6;
	const HEART_RISE = 0.35;
	const HEART_FACING = Math.PI / 4;
	const HEART_TILT = -Math.PI / 4;

	const cat = pets[0];
	const size = island.tileSize;

	// --- Shared geometries ---
	const roundGeometry = new SphereGeometry(1, 12, 10);
	const earGeometry = new ConeGeometry(EAR_RADIUS, EAR_HEIGHT, EAR_SIDES);
	const legGeometry = new CylinderGeometry(LEG_RADIUS, LEG_RADIUS, LEG_HEIGHT, 6);
	const hitGeometry = new BoxGeometry(HIT_WIDTH, HIT_HEIGHT, HIT_WIDTH);
	const heartShape = new Shape();
	heartShape.moveTo(0, -0.5);
	heartShape.bezierCurveTo(-0.9, 0.1, -0.5, 0.75, 0, 0.3);
	heartShape.bezierCurveTo(0.5, 0.75, 0.9, 0.1, 0, -0.5);
	const heartGeometry = new ShapeGeometry(heartShape);
	const geometries = [roundGeometry, earGeometry, legGeometry, hitGeometry, heartGeometry];

	// --- Shared materials ---
	const furMaterial = new MeshLambertMaterial({ color: palette.catFur });
	const accentMaterial = new MeshLambertMaterial({ color: palette.catAccent });
	const hitMaterial = new MeshBasicMaterial();
	const heartMaterial = new MeshBasicMaterial({ color: palette.heart, side: DoubleSide });
	const materials = [furMaterial, accentMaterial, hitMaterial, heartMaterial];

	// --- Roam tiles ---
	function key(tile: Tile): string {
		return `${tile.column},${tile.row}`;
	}

	const blocked = new Set([...plots.map((plot) => plot.tile), stall.tile, shop.tile].map(key));
	const roamTiles: Tile[] = [];
	for (
		let column = cat.homeTile.column - ROAM_TILES;
		column <= cat.homeTile.column + ROAM_TILES;
		column++
	) {
		for (let row = cat.homeTile.row - ROAM_TILES; row <= cat.homeTile.row + ROAM_TILES; row++) {
			const tile = { column, row };
			const inside = column >= 0 && column < island.columns && row >= 0 && row < island.rows;
			if (inside && !blocked.has(key(tile))) roamTiles.push(tile);
		}
	}

	function pathClear(from: Tile, to: Tile): boolean {
		const distance = Math.hypot(to.column - from.column, to.row - from.row);
		const steps = Math.ceil(distance / PATH_STEP);
		for (let step = 1; step < steps; step++) {
			const t = step / steps;
			const tile = {
				column: Math.round(from.column + (to.column - from.column) * t),
				row: Math.round(from.row + (to.row - from.row) * t)
			};
			if (blocked.has(key(tile))) return false;
		}
		return true;
	}

	// --- State ---
	let mode = $state<Mode>('sit');
	let column = $state(cat.homeTile.column);
	let row = $state(cat.homeTile.row);
	let heading = $state(0);
	let hop = $state(0);
	let heartProgress = $state<number | null>(null);
	let target: Tile | null = null;
	let walked = 0;
	let restTimer: ReturnType<typeof setTimeout> | undefined;

	const position = $derived(tileToWorld(island, { column, row }));
	const pose = $derived(POSES[mode]);

	function between(min: number, max: number): number {
		return min + Math.random() * (max - min);
	}

	function rest(next: 'sit' | 'sleep') {
		clearTimeout(restTimer);
		target = null;
		hop = 0;
		mode = next;
		const duration =
			next === 'sit' ? between(SIT_MIN_MS, SIT_MAX_MS) : between(SLEEP_MIN_MS, SLEEP_MAX_MS);
		restTimer = setTimeout(walk, duration);
	}

	function walk() {
		const here = { column, row };
		const options = roamTiles.filter(
			(tile) => (tile.column !== column || tile.row !== row) && pathClear(here, tile)
		);
		if (options.length === 0) {
			rest('sit');
			return;
		}
		target = options[Math.floor(Math.random() * options.length)];
		heading = Math.atan2(target.column - column, target.row - row);
		walked = 0;
		mode = 'walk';
	}

	useTask(
		(delta) => {
			if (heartProgress !== null) {
				const next = heartProgress + (delta * 1000) / HEART_MS;
				heartProgress = next >= 1 ? null : next;
			}
			if (mode !== 'walk' || target === null) return;
			const columns = target.column - column;
			const rows = target.row - row;
			const distance = Math.hypot(columns, rows);
			const step = WALK_SPEED * delta;
			if (distance <= step) {
				column = target.column;
				row = target.row;
				rest(Math.random() < SLEEP_CHANCE ? 'sleep' : 'sit');
				return;
			}
			column += (columns / distance) * step;
			row += (rows / distance) * step;
			walked += delta;
			hop = Math.abs(Math.sin(walked * HOP_SPEED)) * HOP_HEIGHT;
		},
		{ running: () => mode === 'walk' || heartProgress !== null }
	);

	// --- Tap ---
	function tap(event: IntersectionEvent<MouseEvent>) {
		event.stopPropagation();
		rest('sit');
		const result = session.send({ type: 'stroke', petId: cat.id });
		if (result?.ok) heartProgress = 0;
	}

	onMount(() => {
		rest('sit');
	});

	onDestroy(() => {
		clearTimeout(restTimer);
		for (const geometry of geometries) geometry.dispose();
		for (const material of materials) material.dispose();
	});
</script>

<T.Group position.x={position.x} position.z={position.z} scale={size}>
	<!-- Hit box -->
	<T.Mesh
		geometry={hitGeometry}
		material={hitMaterial}
		position.y={HIT_HEIGHT / 2}
		visible={false}
		dispose={false}
		onclick={tap}
	/>

	<T.Group position.y={hop} rotation.y={heading} scale={MODEL_SCALE}>
		<!-- Body -->
		<T.Mesh
			geometry={roundGeometry}
			material={furMaterial}
			position={pose.body.position}
			scale={pose.body.scale}
			castShadow
			dispose={false}
		/>

		<!-- Head -->
		<T.Group position={pose.head}>
			<T.Mesh
				geometry={roundGeometry}
				material={furMaterial}
				scale={HEAD_RADIUS}
				castShadow
				dispose={false}
			/>

			<!-- Ears -->
			{#each [-EAR_X, EAR_X] as x (x)}
				<T.Mesh
					geometry={earGeometry}
					material={accentMaterial}
					position={[x, EAR_Y, 0]}
					dispose={false}
				/>
			{/each}
		</T.Group>

		<!-- Tail -->
		<T.Mesh
			geometry={roundGeometry}
			material={accentMaterial}
			position={pose.tail.position}
			rotation={pose.tail.rotation}
			scale={TAIL_SCALE}
			dispose={false}
		/>

		<!-- Legs -->
		{#each LEGS as leg (leg.id)}
			<T.Mesh
				geometry={legGeometry}
				material={accentMaterial}
				position={[leg.x, LEG_HEIGHT / 2, leg.z]}
				visible={leg.front ? pose.frontLegs : pose.backLegs}
				dispose={false}
			/>
		{/each}
	</T.Group>

	{#if heartProgress !== null}
		<!-- Heart -->
		<T.Group position.y={HEART_Y + HEART_RISE * heartProgress} rotation.y={HEART_FACING}>
			<T.Mesh
				geometry={heartGeometry}
				material={heartMaterial}
				rotation.x={HEART_TILT}
				scale={HEART_SIZE * (1 - heartProgress * heartProgress)}
				dispose={false}
			/>
		</T.Group>
	{/if}
</T.Group>
