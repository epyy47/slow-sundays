<script lang="ts">
	import { onDestroy } from 'svelte';
	import { T, useTask } from '@threlte/core';
	import { HTML, type IntersectionEvent } from '@threlte/extras';
	import {
		BoxGeometry,
		ConeGeometry,
		MeshBasicMaterial,
		MeshLambertMaterial,
		OctahedronGeometry,
		SphereGeometry
	} from 'three';
	import { cropColours } from '#lib/content/cropColours.ts';
	import { crops } from '#lib/content/crops.ts';
	import { island } from '#lib/content/island.ts';
	import { plots } from '#lib/content/plots.ts';
	import { tileToWorld } from '#lib/core/grid.ts';
	import { plotStatus, type PlotStatus } from '#lib/core/plots.ts';
	import { messages } from '#lib/messages/en.ts';
	import { session } from '#lib/session/session.svelte.ts';
	import { palette } from './palette.ts';

	const SOIL_HEIGHT = 0.06;
	const HIT_HEIGHT = 0.5;
	const SPROUT_HEIGHT = 0.4;
	const SPROUT_MIN_SCALE = 0.35;
	const CROP_RADIUS = 0.2;
	const MARKER_Y = 0.85;
	const BOB_HEIGHT = 0.06;
	const BOB_SPEED = 3;
	const LABEL_Y = 0.8;
	const LABEL_MS = 2000;

	const EMPTY: PlotStatus = { status: 'empty', remainingMs: 0, progress: 0 };

	const size = island.tileSize;

	// --- Shared geometries ---
	const soilGeometry = new BoxGeometry(0.86, SOIL_HEIGHT, 0.86);
	const hitGeometry = new BoxGeometry(1, HIT_HEIGHT, 1);
	const sproutGeometry = new ConeGeometry(0.14, SPROUT_HEIGHT, 6);
	const cropGeometry = new SphereGeometry(CROP_RADIUS, 10, 8);
	const tuftGeometry = new ConeGeometry(0.08, 0.16, 5);
	const markerGeometry = new OctahedronGeometry(0.09);
	const geometries = [
		soilGeometry,
		hitGeometry,
		sproutGeometry,
		cropGeometry,
		tuftGeometry,
		markerGeometry
	];

	// --- Shared materials ---
	const soilMaterial = new MeshLambertMaterial({ color: palette.tilled });
	const hitMaterial = new MeshBasicMaterial();
	const sproutMaterial = new MeshLambertMaterial({ color: palette.sprout });
	const markerMaterial = new MeshLambertMaterial({ color: palette.marker });
	const cropMaterials = new Map(
		Object.entries(cropColours).map(([cropId, color]) => [
			cropId,
			new MeshLambertMaterial({ color })
		])
	);
	const materials = [
		soilMaterial,
		hitMaterial,
		sproutMaterial,
		markerMaterial,
		...cropMaterials.values()
	];

	// --- Plot views ---
	const views = $derived(
		plots.map((definition) => {
			const plot = session.state?.plots[definition.id] ?? null;
			const crop = plot === null ? undefined : crops.find((c) => c.id === plot.cropId);
			const status = crop === undefined ? EMPTY : plotStatus(plot, crop, session.gameTime);
			return {
				id: definition.id,
				position: tileToWorld(island, definition.tile),
				cropId: plot?.cropId,
				...status
			};
		})
	);

	// --- Ready marker bob ---
	const anyReady = $derived(views.some((view) => view.status === 'ready'));
	let elapsed = 0;
	let bob = $state(0);

	useTask(
		(delta) => {
			elapsed += delta;
			bob = Math.sin(elapsed * BOB_SPEED) * BOB_HEIGHT;
		},
		{ running: () => anyReady }
	);

	// --- Remaining time label ---
	let labelPlotId = $state<string | null>(null);
	let labelTimer: ReturnType<typeof setTimeout> | undefined;

	function showLabel(plotId: string) {
		clearTimeout(labelTimer);
		labelPlotId = plotId;
		labelTimer = setTimeout(() => {
			labelPlotId = null;
		}, LABEL_MS);
	}

	// --- Tap ---
	function tap(event: IntersectionEvent<MouseEvent>, plotId: string, status: PlotStatus['status']) {
		event.stopPropagation();
		if (status === 'empty') {
			session.send({ type: 'plant', plotId, cropId: session.selectedCropId });
		} else if (status === 'ready') {
			session.send({ type: 'harvest', plotId });
		} else {
			showLabel(plotId);
		}
	}

	onDestroy(() => {
		clearTimeout(labelTimer);
		for (const geometry of geometries) geometry.dispose();
		for (const material of materials) material.dispose();
	});
</script>

{#each views as view (view.id)}
	<T.Group position.x={view.position.x} position.z={view.position.z} scale={size}>
		<!-- Hit box -->
		<T.Mesh
			geometry={hitGeometry}
			material={hitMaterial}
			position.y={HIT_HEIGHT / 2}
			visible={false}
			dispose={false}
			onclick={(event: IntersectionEvent<MouseEvent>) => tap(event, view.id, view.status)}
		/>

		<!-- Soil -->
		<T.Mesh
			geometry={soilGeometry}
			material={soilMaterial}
			position.y={SOIL_HEIGHT / 2}
			receiveShadow
			dispose={false}
		/>

		{#if view.status === 'growing'}
			<!-- Sprout -->
			<T.Group
				position.y={SOIL_HEIGHT}
				scale={SPROUT_MIN_SCALE + (1 - SPROUT_MIN_SCALE) * view.progress}
			>
				<T.Mesh
					geometry={sproutGeometry}
					material={sproutMaterial}
					position.y={SPROUT_HEIGHT / 2}
					castShadow
					dispose={false}
				/>
			</T.Group>

			{#if labelPlotId === view.id}
				<!-- Remaining time label -->
				<HTML position.y={LABEL_Y} center style="pointer-events: none">
					<div class="label">{messages.duration(view.remainingMs)}</div>
				</HTML>
			{/if}
		{:else if view.status === 'ready'}
			<!-- Ripe crop -->
			<T.Mesh
				geometry={cropGeometry}
				material={cropMaterials.get(view.cropId ?? '') ?? sproutMaterial}
				position.y={SOIL_HEIGHT + CROP_RADIUS * 0.8}
				castShadow
				dispose={false}
			/>
			<T.Mesh
				geometry={tuftGeometry}
				material={sproutMaterial}
				position.y={SOIL_HEIGHT + CROP_RADIUS * 1.8 + 0.06}
				dispose={false}
			/>

			<!-- Ready marker -->
			<T.Mesh
				geometry={markerGeometry}
				material={markerMaterial}
				position.y={MARKER_Y + bob}
				dispose={false}
			/>
		{/if}
	</T.Group>
{/each}

<style>
	.label {
		padding: 0.2rem 0.6rem;
		border-radius: 999px;
		background: rgb(30 30 30 / 0.85);
		color: #fff;
		font-family: ui-rounded, system-ui, sans-serif;
		font-size: 0.8rem;
		font-weight: 600;
		line-height: 1.2;
		white-space: nowrap;
		pointer-events: none;
		user-select: none;
	}
</style>
