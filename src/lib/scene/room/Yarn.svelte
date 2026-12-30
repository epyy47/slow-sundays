<script lang="ts">
	import { onDestroy } from 'svelte';
	import { T, useTask, useThrelte } from '@threlte/core';
	import type { IntersectionEvent } from '@threlte/extras';
	import { type Material, Mesh, Quaternion, Vector3 } from 'three';
	import { buildYarn } from './furniture.ts';
	import { requestRoom } from './requests.ts';
	import { yarn, YARN_RADIUS } from './toys.ts';

	let { material }: { material: Material } = $props();

	const ROLL_SECONDS = 0.9;
	const REST_Y = YARN_RADIUS + 0.07;
	const HOP = 0.28;

	const { invalidate } = useThrelte();
	const geometry = buildYarn(YARN_RADIUS);
	// svelte-ignore state_referenced_locally
	const ball = new Mesh(geometry, material);
	ball.castShadow = true;
	ball.receiveShadow = true;
	ball.position.set(yarn.x, REST_Y, yarn.z);

	const axis = new Vector3();
	const spin = new Quaternion();

	useTask(
		(delta) => {
			if (yarn.progress >= 1) return;
			yarn.progress = Math.min(1, yarn.progress + delta / ROLL_SECONDS);
			const eased = 1 - (1 - yarn.progress) ** 3;
			const x = yarn.fromX + (yarn.toX - yarn.fromX) * eased;
			const z = yarn.fromZ + (yarn.toZ - yarn.fromZ) * eased;
			const moved = Math.hypot(x - yarn.x, z - yarn.z);
			if (moved > 0) {
				axis.set(z - yarn.z, 0, yarn.x - x).normalize();
				ball.quaternion.premultiply(spin.setFromAxisAngle(axis, moved / YARN_RADIUS));
			}
			yarn.x = x;
			yarn.z = z;
			const hop = Math.abs(Math.sin(eased * Math.PI * 2)) * HOP * (1 - eased);
			ball.position.set(x, REST_Y + hop, z);
			invalidate();
		},
		{ autoInvalidate: false }
	);

	function tap(event: IntersectionEvent<MouseEvent>) {
		event.stopPropagation();
		requestRoom({ type: 'furniture', id: 'yarn' });
	}

	onDestroy(() => geometry.dispose());
</script>

<T is={ball} dispose={false} onclick={tap} />
