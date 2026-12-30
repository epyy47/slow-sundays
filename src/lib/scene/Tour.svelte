<script lang="ts">
	import { useTask } from '@threlte/core';
	import type { CameraControlsRef } from '@threlte/extras';
	import type { GroundBounds } from '#lib/core/grid.ts';
	import { quality } from '#lib/quality/quality.svelte.ts';
	import {
		dueSteps,
		TOUR_MS,
		TOUR_SETTLE_MS,
		TOUR_STEPS,
		type TourAction,
		type TourZoom
	} from '#lib/quality/tour.ts';
	import { session } from '#lib/session/session.svelte.ts';
	import { requestRoom } from './room/requests.ts';

	let {
		controls,
		bounds,
		distances
	}: {
		controls: CameraControlsRef;
		bounds: GroundBounds;
		distances: Record<TourZoom, number>;
	} = $props();

	let elapsed = -TOUR_SETTLE_MS;

	// --- Actions ---
	function run(action: TourAction): void {
		switch (action.kind) {
			case 'pan':
				void controls.moveTo(action.x * bounds.maxX, 0, action.z * bounds.maxZ, true);
				return;
			case 'zoom':
				void controls.dollyTo(distances[action.to], true);
				return;
			case 'visit':
				requestRoom({ type: 'furniture', id: action.furnitureId });
		}
	}

	// --- Timeline ---
	useTask(
		(delta) => {
			if (quality.tourPhase === 'done') return;
			if (session.status !== 'playing' || quality.displayIntervalMs === null) return;
			const before = elapsed;
			elapsed += delta * 1000;
			if (elapsed < 0) return;
			if (before < 0) quality.beginTour();
			for (const step of dueSteps(TOUR_STEPS, Math.max(before, 0), elapsed)) run(step.action);
			if (elapsed >= TOUR_MS) quality.endTour();
		},
		{ autoInvalidate: false }
	);
</script>
