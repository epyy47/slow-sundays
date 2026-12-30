<script lang="ts">
	import { onDestroy } from 'svelte';
	import { T, useTask, useThrelte } from '@threlte/core';
	import { Matrix4, Quaternion, Vector3 } from 'three';
	import { FIELD } from '#lib/effects/pool.ts';
	import { buildParticleMesh } from './particleMesh.ts';
	import { pool } from './particles.ts';

	const MAX_STEP_S = 0.1;

	const { camera, invalidate } = useThrelte();
	const particles = buildParticleMesh(pool.capacity);
	const { mesh, look, colour } = particles;

	// --- Scratch ---
	const matrix = new Matrix4();
	const position = new Vector3();
	const scale = new Vector3();
	const facing = new Quaternion();
	const roll = new Quaternion();
	const turn = new Quaternion();

	// --- Instances ---
	function write() {
		const data = pool.data;
		const matrices = mesh.instanceMatrix.array;
		const colours = colour.array;
		const looks = look.array;
		facing.copy(camera.current.quaternion);
		for (let slot = 0; slot < pool.count; slot++) {
			const at = slot * FIELD.STRIDE;
			const half = data[at + FIELD.SPIN] / 2;
			roll.set(0, 0, Math.sin(half), Math.cos(half));
			turn.multiplyQuaternions(facing, roll);
			position.set(data[at + FIELD.X], data[at + FIELD.Y], data[at + FIELD.Z]);
			scale.setScalar(data[at + FIELD.SIZE]);
			matrix.compose(position, turn, scale).toArray(matrices, slot * 16);
			colours[slot * 3] = data[at + FIELD.R];
			colours[slot * 3 + 1] = data[at + FIELD.G];
			colours[slot * 3 + 2] = data[at + FIELD.B];
			looks[slot * 2] = data[at + FIELD.SHAPE];
			looks[slot * 2 + 1] = data[at + FIELD.ALPHA];
		}
		mesh.count = pool.count;
		mesh.visible = true;
		mesh.instanceMatrix.needsUpdate = true;
		colour.needsUpdate = true;
		look.needsUpdate = true;
	}

	function hide() {
		if (!mesh.visible) return;
		mesh.visible = false;
		mesh.count = 0;
		invalidate();
	}

	useTask(
		(delta) => {
			if (pool.count > 0) pool.step(Math.min(delta, MAX_STEP_S));
			if (pool.count === 0) {
				hide();
				return;
			}
			write();
			invalidate();
		},
		{ autoInvalidate: false }
	);

	onDestroy(() => {
		pool.clear();
		particles.dispose();
	});
</script>

<T is={mesh} dispose={false} />
