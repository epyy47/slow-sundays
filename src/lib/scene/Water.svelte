<script lang="ts">
	import { T, useTask } from '@threlte/core';
	import { BufferGeometry, Color, Float32BufferAttribute, type Mesh } from 'three';
	import { quality } from '#lib/quality/quality.svelte.ts';
	import { palette } from './palette.ts';

	interface Band {
		inner: number;
		outer: number;
		innerAlpha: number;
		outerAlpha: number;
		colour: string;
	}

	let { width, depth }: { width: number; depth: number } = $props();

	const WATER_Y = -1.1;
	const WATER_RADIUS = 200;
	const WATER_SEGMENTS = 48;
	const LAYER_STEP = 0.004;
	const CORNER_SEGMENTS = 8;
	const CORNER_RADIUS = 0.3;

	// --- Bands ---
	const SHALLOW: Band = {
		inner: -0.2,
		outer: 2.4,
		innerAlpha: 0.75,
		outerAlpha: 0,
		colour: palette.shallow
	};
	const FOAM: Band = {
		inner: -0.2,
		outer: 0.22,
		innerAlpha: 0.9,
		outerAlpha: 0.9,
		colour: palette.foam
	};

	// --- Pulse ---
	const PULSE_SECONDS = 5;
	const SHALLOW_SWELL = 0.015;
	const FOAM_SWELL = 0.012;

	function outline(reach: number): number[] {
		const radius = CORNER_RADIUS + reach;
		const halfWidth = width / 2 - CORNER_RADIUS;
		const halfDepth = depth / 2 - CORNER_RADIUS;
		const corners = [
			[halfWidth, halfDepth],
			[-halfWidth, halfDepth],
			[-halfWidth, -halfDepth],
			[halfWidth, -halfDepth]
		];
		const points: number[] = [];
		corners.forEach(([x, y], corner) => {
			for (let step = 0; step <= CORNER_SEGMENTS; step++) {
				const angle = ((corner + step / CORNER_SEGMENTS) * Math.PI) / 2;
				points.push(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
			}
		});
		return points;
	}

	function bandGeometry(band: Band): BufferGeometry {
		const inner = outline(band.inner);
		const outer = outline(band.outer);
		const count = inner.length / 2;
		const { r, g, b } = new Color(band.colour);
		const positions: number[] = [];
		const colours: number[] = [];
		const indices: number[] = [];
		for (let point = 0; point < count; point++) {
			positions.push(inner[point * 2], inner[point * 2 + 1], 0);
			positions.push(outer[point * 2], outer[point * 2 + 1], 0);
			colours.push(r, g, b, band.innerAlpha, r, g, b, band.outerAlpha);
			const next = (point + 1) % count;
			indices.push(point * 2, point * 2 + 1, next * 2 + 1, point * 2, next * 2 + 1, next * 2);
		}
		const geometry = new BufferGeometry();
		geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
		geometry.setAttribute('color', new Float32BufferAttribute(colours, 4));
		geometry.setIndex(indices);
		return geometry;
	}

	const shallowGeometry = $derived(bandGeometry(SHALLOW));
	const foamGeometry = $derived(bandGeometry(FOAM));

	$effect(() => {
		const geometries = [shallowGeometry, foamGeometry];
		return () => {
			for (const geometry of geometries) geometry.dispose();
		};
	});

	let shallow = $state.raw<Mesh>();
	let foam = $state.raw<Mesh>();
	let time = 0;

	const density = $derived(quality.effectsDensity);
	const animated = $derived(density > 0);

	useTask(
		(delta) => {
			time += delta;
			const wave = 0.5 - 0.5 * Math.cos((time / PULSE_SECONDS) * Math.PI * 2);
			const shallowScale = 1 + SHALLOW_SWELL * density * (1 - wave);
			const foamScale = 1 + FOAM_SWELL * density * wave;
			shallow?.scale.set(shallowScale, shallowScale, 1);
			foam?.scale.set(foamScale, foamScale, 1);
		},
		{ running: () => animated }
	);
</script>

<!-- Sea -->
<T.Mesh position.y={WATER_Y} rotation.x={-Math.PI / 2}>
	<T.CircleGeometry args={[WATER_RADIUS, WATER_SEGMENTS]} />
	<T.MeshBasicMaterial color={palette.water} />
</T.Mesh>

<!-- Shallows -->
<T.Mesh
	bind:ref={shallow}
	geometry={shallowGeometry}
	position.y={WATER_Y + LAYER_STEP}
	rotation.x={-Math.PI / 2}
	renderOrder={1}
	dispose={false}
>
	<T.MeshBasicMaterial vertexColors transparent depthWrite={false} />
</T.Mesh>

<!-- Foam -->
<T.Mesh
	bind:ref={foam}
	geometry={foamGeometry}
	position.y={WATER_Y + LAYER_STEP * 2}
	rotation.x={-Math.PI / 2}
	renderOrder={2}
	dispose={false}
>
	<T.MeshBasicMaterial vertexColors transparent depthWrite={false} />
</T.Mesh>
