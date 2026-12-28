<script lang="ts" module>
	import { CanvasTexture, CircleGeometry, MeshBasicMaterial } from 'three';

	const TEXTURE_SIZE = 64;
	const SEGMENTS = 20;
	const LIFT = 0.012;
	const OPACITY = 0.32;

	// --- Shared resources ---
	let shared: { geometry: CircleGeometry; material: MeshBasicMaterial } | undefined;

	function resources() {
		if (shared) return shared;
		const canvas = document.createElement('canvas');
		canvas.width = TEXTURE_SIZE;
		canvas.height = TEXTURE_SIZE;
		const context = canvas.getContext('2d');
		if (context) {
			const half = TEXTURE_SIZE / 2;
			const gradient = context.createRadialGradient(half, half, 0, half, half, half);
			gradient.addColorStop(0, 'rgb(0 0 0 / 1)');
			gradient.addColorStop(0.55, 'rgb(0 0 0 / 0.7)');
			gradient.addColorStop(1, 'rgb(0 0 0 / 0)');
			context.fillStyle = gradient;
			context.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
		}
		const geometry = new CircleGeometry(1, SEGMENTS);
		geometry.rotateX(-Math.PI / 2);
		const material = new MeshBasicMaterial({
			map: new CanvasTexture(canvas),
			color: '#3a2a14',
			transparent: true,
			opacity: OPACITY,
			depthWrite: false
		});
		shared = { geometry, material };
		return shared;
	}
</script>

<script lang="ts">
	import { T } from '@threlte/core';

	let {
		radius = 0.3,
		stretch = 1,
		y = 0
	}: { radius?: number; stretch?: number; y?: number } = $props();

	const { geometry, material } = resources();
</script>

<T.Mesh
	{geometry}
	{material}
	position.y={y + LIFT}
	scale={[radius, 1, radius * stretch]}
	renderOrder={1}
	dispose={false}
/>
