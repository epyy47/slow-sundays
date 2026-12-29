<script lang="ts">
	import { onDestroy } from 'svelte';
	import { T, useTask, useThrelte } from '@threlte/core';
	import { Matrix4, Quaternion, Vector3 } from 'three';
	import type { GroundBounds } from '#lib/core/grid.ts';
	import { FIELD } from '#lib/effects/pool.ts';
	import { quality } from '#lib/quality/quality.svelte.ts';
	import { buildParticleMesh } from './particleMesh.ts';
	import { drift, pool } from './particles.ts';

	let { bounds }: { bounds?: GroundBounds } = $props();

	const MAX_STEP_S = 0.1;

	// --- Petals ---
	const PETALS_PER_SECOND = 1.4;
	const PETAL_MIN_Y = 2.8;
	const PETAL_MAX_Y = 3.6;
	const PETAL_UPWIND = 3;
	const PETAL_DOWNWIND = 1;

	// --- Water glints ---
	const GLINTS_PER_SECOND = 5;
	const GLINT_Y = -1.07;
	const SHORE_REACH = 1.9;
	const GLINT_BAND = 4;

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

	const density = $derived(bounds === undefined ? 0 : quality.effectsDensity);

	let petalClock = 0;
	let glintClock = 0;

	function between(min: number, max: number): number {
		return min + Math.random() * (max - min);
	}

	// --- Ambient ---
	function spawnPetal(area: GroundBounds) {
		drift(
			'petal',
			between(area.minX - PETAL_UPWIND, area.maxX - PETAL_DOWNWIND),
			between(PETAL_MIN_Y, PETAL_MAX_Y),
			between(area.minZ - PETAL_DOWNWIND, area.maxZ)
		);
	}

	function spawnGlint(area: GroundBounds) {
		const out = SHORE_REACH + Math.random() * GLINT_BAND;
		const reach = SHORE_REACH + GLINT_BAND;
		const side = Math.floor(Math.random() * 4);
		if (side < 2) {
			const x = between(area.minX - reach, area.maxX + reach);
			drift('glint', x, GLINT_Y, side === 0 ? area.maxZ + out : area.minZ - out);
		} else {
			const z = between(area.minZ - reach, area.maxZ + reach);
			drift('glint', side === 2 ? area.maxX + out : area.minX - out, GLINT_Y, z);
		}
	}

	function spawnAmbient(area: GroundBounds, amount: number) {
		petalClock += amount * PETALS_PER_SECOND;
		while (petalClock >= 1) {
			petalClock -= 1;
			spawnPetal(area);
		}
		glintClock += amount * GLINTS_PER_SECOND;
		while (glintClock >= 1) {
			glintClock -= 1;
			spawnGlint(area);
		}
	}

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
			const step = Math.min(delta, MAX_STEP_S);
			if (bounds !== undefined && density > 0) spawnAmbient(bounds, step * density);
			if (pool.count > 0) pool.step(step);
			if (pool.count === 0) {
				hide();
				return;
			}
			write();
			invalidate();
		},
		{ autoInvalidate: false }
	);

	// --- Ambient off ---
	$effect(() => {
		if (density > 0) return;
		petalClock = 0;
		glintClock = 0;
		pool.clear();
	});

	onDestroy(() => {
		pool.clear();
		particles.dispose();
	});
</script>

<T is={mesh} dispose={false} />
