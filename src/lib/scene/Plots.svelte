<script lang="ts">
	import { onDestroy } from 'svelte';
	import { T, useTask, useThrelte } from '@threlte/core';
	import { HTML, type IntersectionEvent } from '@threlte/extras';
	import {
		BoxGeometry,
		MeshBasicMaterial,
		MeshLambertMaterial,
		OctahedronGeometry,
		type Group
	} from 'three';
	import { models, type ModelId } from '#lib/assets/manifest.ts';
	import { cropModels } from '#lib/content/cropModels.ts';
	import { crops } from '#lib/content/crops.ts';
	import { island } from '#lib/content/island.ts';
	import { items } from '#lib/content/items.ts';
	import { plots } from '#lib/content/plots.ts';
	import { tileToWorld } from '#lib/core/grid.ts';
	import { plotStatus, type PlotStatus } from '#lib/core/plots.ts';
	import { effectFor, ripened, type PlotReading } from '#lib/effects/feedback.ts';
	import { cropTints } from '#lib/effects/recipes.ts';
	import { messages } from '#lib/messages/en.ts';
	import { quality } from '#lib/quality/quality.svelte.ts';
	import { session } from '#lib/session/session.svelte.ts';
	import BlobShadow from './BlobShadow.svelte';
	import ModelMesh from './ModelMesh.svelte';
	import { palette } from './palette.ts';
	import { burst } from './particles.ts';

	const SOIL_HEIGHT = 0.06;
	const HIT_HEIGHT = 0.5;
	const SHADOW_MIN = 0.12;
	const SHADOW_MAX = 0.42;
	const SHADOW_SPREAD = 0.7;
	const MARKER_GAP = 0.2;
	const BOB_HEIGHT = 0.06;
	const BOB_SPEED = 3;
	const LABEL_Y = 0.8;
	const LABEL_MS = 2000;

	// --- Feedback heights ---
	const PUFF_Y = 0.1;
	const POP_Y = 0.3;
	const SPARKLE_Y = 0.6;

	// --- Crop sway ---
	const SWAY_ANGLE = 0.06;
	const SWAY_SPEED = 1.7;
	const SWAY_PHASE = 1.3;
	const SWAY_TILT = 0.6;
	const SWAY_TILT_SPEED = 0.7;

	const EMPTY: PlotStatus = { status: 'empty', remainingMs: 0, progress: 0 };

	const size = island.tileSize;
	const { invalidate } = useThrelte();

	// --- Shared geometries ---
	const soilGeometry = new BoxGeometry(0.86, SOIL_HEIGHT, 0.86);
	const hitGeometry = new BoxGeometry(1, HIT_HEIGHT, 1);
	const markerGeometry = new OctahedronGeometry(0.09);
	const geometries = [soilGeometry, hitGeometry, markerGeometry];

	// --- Shared materials ---
	const soilMaterial = new MeshLambertMaterial({ color: palette.tilled });
	const hitMaterial = new MeshBasicMaterial();
	const markerMaterial = new MeshLambertMaterial({ color: palette.marker });
	const materials = [soilMaterial, hitMaterial, markerMaterial];

	// --- Ready marker height ---
	function markerY(model: ModelId, scale: number): number {
		return SOIL_HEIGHT + models[model].bounds.max[1] * scale + MARKER_GAP;
	}

	// --- Crop shadows ---
	function shadowRadius(model: ModelId, scale: number): number {
		const { min, max } = models[model].bounds;
		const reach = Math.max(-min[0], max[0], -min[2], max[2]) * scale * SHADOW_SPREAD;
		return Math.min(SHADOW_MAX, Math.max(SHADOW_MIN, reach));
	}

	// --- Crop models ---
	function cropModel(cropId: string | undefined, status: PlotStatus): ModelId | null {
		const entry = cropId === undefined ? undefined : cropModels[cropId];
		if (entry === undefined || status.status === 'empty') return null;
		if (status.status === 'ready') return entry.ready as ModelId;
		const step = Math.min(
			entry.growing.length - 1,
			Math.floor(status.progress * entry.growing.length)
		);
		return entry.growing[step] as ModelId;
	}

	// --- Plot views ---
	const views = $derived(
		plots.map((definition) => {
			const plot = session.state?.plots[definition.id] ?? null;
			const crop = plot === null ? undefined : crops.find((c) => c.id === plot.cropId);
			const status = crop === undefined ? EMPTY : plotStatus(plot, crop, session.gameTime);
			return {
				id: definition.id,
				position: tileToWorld(island, definition.tile),
				model: cropModel(plot?.cropId, status),
				scale: cropModels[plot?.cropId ?? '']?.scale ?? 1,
				lift: cropModels[plot?.cropId ?? '']?.lift ?? 0,
				...status
			};
		})
	);

	// --- Ready marker bob ---
	const density = $derived(quality.effectsDensity);
	const bobbing = $derived(density > 0 && views.some((view) => view.status === 'ready'));
	let elapsed = 0;
	let bob = $state(0);

	useTask(
		(delta) => {
			elapsed += delta;
			bob = Math.sin(elapsed * BOB_SPEED) * BOB_HEIGHT;
		},
		{ running: () => bobbing }
	);

	// --- Crop sway ---
	const cropGroups: (Group | null)[] = plots.map(() => null);
	const trackers = plots.map((_, index) => (group: Group) => {
		cropGroups[index] = group;
		return () => {
			cropGroups[index] = null;
		};
	});
	const swaying = $derived(density > 0 && views.some((view) => view.model !== null));
	let swayTime = 0;

	useTask(
		(delta) => {
			swayTime += delta;
			const reach = SWAY_ANGLE * density;
			for (let index = 0; index < cropGroups.length; index++) {
				const group = cropGroups[index];
				if (group === null) continue;
				const phase = swayTime * SWAY_SPEED + index * SWAY_PHASE;
				group.rotation.z = Math.sin(phase) * reach;
				group.rotation.x = Math.cos(phase * SWAY_TILT_SPEED) * reach * SWAY_TILT;
			}
		},
		{ running: () => swaying }
	);

	$effect(() => {
		if (swaying) return;
		for (const group of cropGroups) group?.rotation.set(0, 0, 0);
		invalidate();
	});

	// --- Feedback ---
	function place(plotId: string) {
		const definition = plots.find((plot) => plot.id === plotId);
		return definition === undefined ? null : tileToWorld(island, definition.tile);
	}

	$effect(() =>
		session.onCommand((command, before) => {
			if (command.type !== 'plant' && command.type !== 'harvest') return;
			const effect = effectFor(command, items);
			const at = place(command.plotId);
			if (effect === null || at === null) return;
			if (command.type === 'plant') {
				burst(effect, at.x, PUFF_Y * size, at.z);
			} else {
				burst(
					effect,
					at.x,
					POP_Y * size,
					at.z,
					cropTints[before.plots[command.plotId]?.cropId ?? '']
				);
			}
		})
	);

	// --- Ripe sparkle ---
	let readings: Record<string, PlotReading> | null = null;

	$effect(() => {
		const next: Record<string, PlotReading> = {};
		for (const view of views) next[view.id] = view.status;
		for (const plotId of ripened(readings, next)) {
			const at = place(plotId);
			if (at !== null) burst('ripe', at.x, SPARKLE_Y * size, at.z);
		}
		readings = next;
	});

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

{#each views as view, index (view.id)}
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

		{#if view.model !== null}
			<!-- Crop -->
			<BlobShadow radius={shadowRadius(view.model, view.scale)} y={SOIL_HEIGHT} />
			<T.Group position.y={SOIL_HEIGHT + view.lift} scale={view.scale} oncreate={trackers[index]}>
				<ModelMesh id={view.model} />
			</T.Group>
		{/if}

		{#if view.status === 'growing' && labelPlotId === view.id}
			<!-- Remaining time label -->
			<HTML position.y={LABEL_Y} center style="pointer-events: none">
				<div class="label">{messages.duration(view.remainingMs)}</div>
			</HTML>
		{:else if view.status === 'ready' && view.model !== null}
			<!-- Ready marker -->
			<T.Mesh
				geometry={markerGeometry}
				material={markerMaterial}
				position.y={markerY(view.model, view.scale) + (bobbing ? bob : 0)}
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
