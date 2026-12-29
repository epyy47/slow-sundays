<script lang="ts">
	import { T } from '@threlte/core';
	import { CameraControls, CameraControlsRef } from '@threlte/extras';
	import { Box3, MathUtils, Vector3 } from 'three';
	import type { GroundBounds } from '#lib/core/grid.ts';
	import { quality } from '#lib/quality/quality.svelte.ts';

	let { bounds }: { bounds: GroundBounds } = $props();

	const { ACTION } = CameraControlsRef;

	const AZIMUTH = MathUtils.degToRad(45);
	const POLAR = MathUtils.degToRad(42);
	const START_DISTANCE = 42;
	const SMOOTH_TIME = 0.2;
	const DRAGGING_SMOOTH_TIME = 0.05;

	const boundary = $derived(
		new Box3(new Vector3(bounds.minX, 0, bounds.minZ), new Vector3(bounds.maxX, 0, bounds.maxZ))
	);

	const start = new Vector3().setFromSphericalCoords(START_DISTANCE, POLAR, AZIMUTH);

	function setup(controls: CameraControlsRef) {
		void controls.setLookAt(start.x, start.y, start.z, 0, 0, 0, false);
		controls.setBoundary(boundary);
	}
</script>

<T.PerspectiveCamera makeDefault fov={25} near={1} far={300} position={start.toArray()}>
	<CameraControls
		minPolarAngle={POLAR}
		maxPolarAngle={POLAR}
		minAzimuthAngle={AZIMUTH}
		maxAzimuthAngle={AZIMUTH}
		minDistance={16}
		maxDistance={80}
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
