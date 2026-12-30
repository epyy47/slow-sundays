<script lang="ts">
	import { T, useTask, useThrelte } from '@threlte/core';
	import { Group } from 'three';
	import { laser } from './toys.ts';

	const LIFT = 0.085;
	const PULSE_SPEED = 14;

	const { invalidate } = useThrelte();
	const dot = new Group();
	dot.visible = false;
	let time = 0;

	useTask(
		(delta) => {
			if (!laser.on && !dot.visible) return;
			time += delta;
			dot.visible = laser.on;
			dot.position.set(laser.x, LIFT, laser.z);
			dot.scale.setScalar(1 + Math.sin(time * PULSE_SPEED) * 0.12);
			invalidate();
		},
		{ autoInvalidate: false }
	);
</script>

<T is={dot} dispose={false} rotation.x={-Math.PI / 2}>
	<T.Mesh renderOrder={3}>
		<T.CircleGeometry args={[0.2, 40]} />
		<T.MeshBasicMaterial color="#ff2a3a" transparent opacity={0.28} depthWrite={false} />
	</T.Mesh>
	<T.Mesh position.z={0.002} renderOrder={4}>
		<T.CircleGeometry args={[0.085, 32]} />
		<T.MeshBasicMaterial color="#ff3344" />
	</T.Mesh>
</T>
