<script lang="ts">
	import { untrack } from 'svelte';
	import { T, useThrelte } from '@threlte/core';
	import { CameraControls, CameraControlsRef } from '@threlte/extras';
	import { Box3, MathUtils, Vector3 } from 'three';
	import type { GroundBounds } from '#lib/core/grid.ts';
	import { quality } from '#lib/quality/quality.svelte.ts';
	import Tour from './Tour.svelte';

	interface Props {
		bounds: GroundBounds;
		// Ground span and height that the first view fits on screen.
		fit?: { width: number; height: number };
		focusY?: number;
	}

	let { bounds, fit, focusY = 0 }: Props = $props();

	const { size } = useThrelte();

	const { ACTION } = CameraControlsRef;

	const AZIMUTH = MathUtils.degToRad(45);
	const POLAR = MathUtils.degToRad(52);
	const FOV = 25;
	const FAR_DISTANCE = 42;
	const MIN_DISTANCE = 9;
	const MAX_DISTANCE = 80;
	const SMOOTH_TIME = 0.2;
	const DRAGGING_SMOOTH_TIME = 0.05;

	const boundary = $derived(
		new Box3(
			new Vector3(bounds.minX, focusY, bounds.minZ),
			new Vector3(bounds.maxX, focusY, bounds.maxZ)
		)
	);

	function startDistance(): number {
		if (fit === undefined) return FAR_DISTANCE;
		const { width, height } = size.current;
		const perUnit = 2 * Math.tan(MathUtils.degToRad(FOV) / 2);
		const aspect = height > 0 ? width / height : 1;
		const distance = Math.max(fit.height, fit.width / aspect) / perUnit;
		return MathUtils.clamp(distance, MIN_DISTANCE, MAX_DISTANCE);
	}

	const home = untrack(startDistance);
	const start = new Vector3().setFromSphericalCoords(home, POLAR, AZIMUTH);

	let controls = $state.raw<CameraControlsRef | null>(null);

	function setup(created: CameraControlsRef) {
		void created.setLookAt(start.x, start.y + focusY, start.z, 0, focusY, 0, false);
		created.setBoundary(boundary);
		controls = created;
	}
</script>

<T.PerspectiveCamera makeDefault fov={FOV} near={1} far={300} position={start.toArray()}>
	<CameraControls
		minPolarAngle={POLAR}
		maxPolarAngle={POLAR}
		minAzimuthAngle={AZIMUTH}
		maxAzimuthAngle={AZIMUTH}
		minDistance={MIN_DISTANCE}
		maxDistance={MAX_DISTANCE}
		smoothTime={quality.motion.cameraEase ? SMOOTH_TIME : 0}
		draggingSmoothTime={quality.motion.cameraEase ? DRAGGING_SMOOTH_TIME : 0}
		mouseButtons.left={ACTION.SCREEN_PAN}
		mouseButtons.right={ACTION.SCREEN_PAN}
		mouseButtons.middle={ACTION.NONE}
		mouseButtons.wheel={ACTION.DOLLY}
		touches.one={ACTION.TOUCH_SCREEN_PAN}
		touches.two={ACTION.TOUCH_DOLLY_SCREEN_PAN}
		touches.three={ACTION.NONE}
		oncreate={setup}
	/>
</T.PerspectiveCamera>

{#if quality.tourPhase !== 'off' && controls !== null}
	<Tour {controls} {bounds} distances={{ in: MIN_DISTANCE, out: MAX_DISTANCE, home }} />
{/if}
