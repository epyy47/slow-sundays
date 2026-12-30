<script lang="ts" module>
	// Soft darkening where furniture meets the floor: [x, z, width, depth].
	const FOOTPRINTS: readonly (readonly [number, number, number, number])[] = [
		[-0.6, -3.25, 3.2, 1.45],
		[2.85, -2.85, 2, 2],
		[3, 1, 1.5, 1.5],
		[-3.2, 1.5, 0.7, 2.3],
		[-0.44, 3.55, 1.6, 0.8],
		[-3.3, -3.3, 0.7, 0.7],
		[-3.68, -2.05, 0.55, 1.45],
		[1.55, -3.6, 0.6, 0.6],
		[-4.1, 0, 0.2, 8.4],
		[0, -4.1, 8.4, 0.2]
	];
	const SIZE = 1024;
	const SPAN = 9;
	const BLUR = 0.26;
	const OPACITY = 0.42;
	const OFFSCREEN = 10_000;
</script>

<script lang="ts">
	import { onDestroy } from 'svelte';
	import { T } from '@threlte/core';
	import { CanvasTexture } from 'three';

	const scale = SIZE / SPAN;
	const canvas = document.createElement('canvas');
	canvas.width = SIZE;
	canvas.height = SIZE;
	const context = canvas.getContext('2d');
	if (context) {
		context.shadowColor = '#000';
		context.shadowBlur = BLUR * scale * 2;
		context.shadowOffsetX = OFFSCREEN;
		for (const [x, z, width, depth] of FOOTPRINTS) {
			context.fillRect(
				(x - width / 2 + SPAN / 2) * scale - OFFSCREEN,
				(z - depth / 2 + SPAN / 2) * scale,
				width * scale,
				depth * scale
			);
		}
	}
	const texture = new CanvasTexture(canvas);
	texture.anisotropy = 8;

	onDestroy(() => texture.dispose());
</script>

<T.Mesh position.y={0.006} rotation.x={-Math.PI / 2} renderOrder={1}>
	<T.PlaneGeometry args={[SPAN, SPAN]} />
	<T.MeshBasicMaterial
		map={texture}
		color="#5b2f14"
		transparent
		opacity={OPACITY}
		depthWrite={false}
	/>
</T.Mesh>
