<script lang="ts">
	import { T } from '@threlte/core';
	import type { IntersectionEvent } from '@threlte/extras';
	import { stallBuilding } from '#lib/content/dressing.ts';
	import { island } from '#lib/content/island.ts';
	import { items } from '#lib/content/items.ts';
	import { tileToWorld } from '#lib/core/grid.ts';
	import { effectFor } from '#lib/effects/feedback.ts';
	import { session } from '#lib/session/session.svelte.ts';
	import { burst } from './particles.ts';

	let { onstall }: { onstall: () => void } = $props();

	// --- Hit box ---
	const HIT_WIDTH = 1.8;
	const HIT_HEIGHT = 1;
	const HIT_DEPTH = 1.3;

	// --- Sell sparkle ---
	const SPARKLE_Y = 0.75;

	const position = tileToWorld(island, stallBuilding);
	const size = island.tileSize * stallBuilding.scale;

	$effect(() =>
		session.onCommand((command) => {
			if (effectFor(command, items) === 'sell')
				burst('sell', position.x, SPARKLE_Y * size, position.z);
		})
	);

	function tap(event: IntersectionEvent<MouseEvent>) {
		event.stopPropagation();
		onstall();
	}
</script>

<T.Mesh
	position={[position.x, (HIT_HEIGHT / 2) * size, position.z]}
	rotation.y={stallBuilding.turn ?? 0}
	scale={size}
	visible={false}
	onclick={tap}
>
	<T.BoxGeometry args={[HIT_WIDTH, HIT_HEIGHT, HIT_DEPTH]} />
	<T.MeshBasicMaterial />
</T.Mesh>
