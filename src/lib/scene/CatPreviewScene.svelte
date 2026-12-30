<script lang="ts">
	import { T } from '@threlte/core';
	import { interactivity } from '@threlte/extras';
	import { MathUtils, MeshLambertMaterial, Vector3, type PerspectiveCamera } from 'three';
	import Background from './Background.svelte';
	import { tokens } from '#lib/assets/tokens.ts';
	import { room } from '#lib/content/room.ts';
	import { gridBounds } from '#lib/core/grid.ts';
	import CameraRig from './CameraRig.svelte';
	import Cat from './Cat.svelte';
	import Lights from './Lights.svelte';
	import { palette } from './palette.ts';
	import Particles from './Particles.svelte';
	import type { Coat } from './cat/geometry.ts';
	import type { Mode } from './cat/poses.ts';
	import { buildShell } from './room/furniture.ts';

	type View = 'game' | 'near' | 'close' | 'front';

	let { view = 'near', coat }: { view?: View; coat?: Coat } = $props();

	const AZIMUTH = MathUtils.degToRad(45);
	const SPACING = 0.78;
	const THREE_QUARTER = AZIMUTH - 0.55;

	const SHOTS: Record<Exclude<View, 'game'>, { distance: number; polar: number; lift: number }> = {
		near: { distance: 9, polar: 42, lift: 0.3 },
		close: { distance: 6.8, polar: 60, lift: 0.4 },
		front: { distance: 6.5, polar: 74, lift: 0.35 }
	};

	const bounds = gridBounds(room);
	const shell = buildShell();
	const shellMaterial = new MeshLambertMaterial({ vertexColors: true });

	const cats: { mode: Mode; x: number; z: number; heading: number }[] = (
		['walk', 'sit', 'sleep', 'sploot'] as const
	).map((mode, index) => ({
		mode,
		x: (index - 1.5) * SPACING,
		z: (1.5 - index) * SPACING,
		heading: mode === 'sploot' ? THREE_QUARTER + 1.5 : THREE_QUARTER
	}));

	const shot = $derived(view === 'game' ? null : SHOTS[view]);
	const eye = $derived(
		shot === null
			? null
			: new Vector3()
					.setFromSphericalCoords(shot.distance, MathUtils.degToRad(shot.polar), AZIMUTH)
					.add(new Vector3(0, shot.lift, 0))
	);

	function aim(camera: PerspectiveCamera) {
		camera.lookAt(0, shot?.lift ?? 0, 0);
	}

	interactivity();
</script>

<Background color={tokens.water} />
{#if eye === null}
	<CameraRig {bounds} />
{:else}
	{#key view}
		<T.PerspectiveCamera
			makeDefault
			fov={25}
			near={1}
			far={300}
			position={eye.toArray()}
			oncreate={aim}
		/>
	{/key}
{/if}
<Lights reach={4} sunAt={[2.5, 13, 11]} bounce={palette.plaster} />
<T.Mesh geometry={shell} material={shellMaterial} receiveShadow />
<Particles />

{#each cats as pin (pin.mode)}
	<Cat {pin} {coat} />
{/each}
