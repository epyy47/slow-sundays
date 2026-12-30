<script lang="ts">
	import { onDestroy } from 'svelte';
	import { T, useTask, useThrelte } from '@threlte/core';
	import type { IntersectionEvent } from '@threlte/extras';
	import {
		type Material,
		Mesh,
		MeshBasicMaterial,
		Quaternion,
		SphereGeometry,
		Vector3
	} from 'three';
	import { buildYarn } from './furniture.ts';
	import { requestRoom } from './requests.ts';
	import { rugHeight } from './rug.ts';
	import { rollYarn, yarn, YARN_RADIUS } from './toys.ts';

	let { material }: { material: Material } = $props();

	const TAP_RADIUS = 0.32;
	const FLOOR_GAP = 0.01;
	const MAX_STEP_S = 0.1;

	const { invalidate, renderer } = useThrelte();
	const geometry = buildYarn(YARN_RADIUS);
	// svelte-ignore state_referenced_locally
	const ball = new Mesh(geometry, material);
	// A bigger, simpler ball takes the taps.
	const targetGeometry = new SphereGeometry(TAP_RADIUS, 8, 6);
	const targetMaterial = new MeshBasicMaterial();
	const target = new Mesh(targetGeometry, targetMaterial);
	ball.castShadow = true;
	ball.receiveShadow = true;
	place();

	const axis = new Vector3();
	const spin = new Quaternion();

	function place() {
		ball.position.set(yarn.x, YARN_RADIUS + FLOOR_GAP + rugHeight(yarn.x, yarn.z), yarn.z);
		target.position.copy(ball.position);
	}

	useTask(
		(delta) => {
			const { x, z } = yarn;
			if (!rollYarn(Math.min(delta, MAX_STEP_S))) return;
			axis.set(yarn.z - z, 0, x - yarn.x);
			const moved = axis.length();
			if (moved > 0) {
				ball.quaternion.premultiply(
					spin.setFromAxisAngle(axis.divideScalar(moved), moved / YARN_RADIUS)
				);
			}
			place();
			renderer.shadowMap.needsUpdate = true;
			invalidate();
		},
		{ autoInvalidate: false }
	);

	function tap(event: IntersectionEvent<MouseEvent>) {
		event.stopPropagation();
		requestRoom({ type: 'furniture', id: 'yarn' });
	}

	onDestroy(() => {
		geometry.dispose();
		targetGeometry.dispose();
		targetMaterial.dispose();
	});
</script>

<T is={ball} dispose={false} />
<T is={target} dispose={false} visible={false} onclick={tap} />
