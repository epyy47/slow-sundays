<script lang="ts">
	import { useTask } from '@threlte/core';
	import type { CameraControlsRef } from '@threlte/extras';
	import { crops } from '#lib/content/crops.ts';
	import { items } from '#lib/content/items.ts';
	import { pets } from '#lib/content/pets.ts';
	import { plots } from '#lib/content/plots.ts';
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
	function sellAll(): void {
		for (const crop of crops) {
			const quantity = session.state?.inventory[crop.id] ?? 0;
			if (quantity > 0) session.send({ type: 'sell', cropId: crop.id, quantity });
		}
	}

	function feed(): void {
		const food = items.find((item) => item.kind === 'food');
		const pet = pets.at(0);
		if (!food || !pet) return;
		session.send({ type: 'buy', itemId: food.id, quantity: 1 });
		session.send({ type: 'give', petId: pet.id, itemId: food.id });
	}

	function run(action: TourAction): void {
		switch (action.kind) {
			case 'pan':
				void controls.moveTo(action.x * bounds.maxX, 0, action.z * bounds.maxZ, true);
				return;
			case 'zoom':
				void controls.dollyTo(distances[action.to], true);
				return;
			case 'harvest': {
				const plot = plots.at(action.plot);
				if (plot) session.send({ type: 'harvest', plotId: plot.id });
				return;
			}
			case 'plant': {
				const plot = plots.at(action.plot);
				const crop = crops[action.plot % crops.length];
				if (plot) session.send({ type: 'plant', plotId: plot.id, cropId: crop.id });
				return;
			}
			case 'sell':
				sellAll();
				return;
			case 'feed':
				feed();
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
