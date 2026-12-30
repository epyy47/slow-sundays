<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import { T, useTask, useThrelte } from '@threlte/core';
	import { Mesh, Vector3 } from 'three';
	import type { CatGeometry } from '../cat/geometry.ts';
	import { HAND_SIZE } from '../cat/hand.ts';
	import { glove, places } from './hiding.ts';

	// The player hides as the glove that pets Sundae. Only the fingertips stick out.
	let { geometry, scale }: { geometry: CatGeometry; scale: number } = $props();

	const SIZE = 1.35;
	const LENGTH = 0.2;
	const UP = 0.95;
	const PEEKING = 0.42;
	const BURIED = -0.1;
	const SLIDE_SPEED = 7;
	const WIGGLE_SPEED = 17;

	const { invalidate, renderer } = useThrelte();

	const hand = untrack(() => new Mesh(geometry.hand, geometry.material));
	const size = untrack(() => scale) * HAND_SIZE * SIZE;
	hand.scale.setScalar(size);
	hand.castShadow = true;
	hand.receiveShadow = true;
	hand.visible = false;
	const outward = new Vector3();
	let out = BURIED;
	let time = 0;

	useTask(
		(delta) => {
			if (glove.place === null) {
				if (!hand.visible) return;
				hand.visible = false;
				out = BURIED;
				renderer.shadowMap.needsUpdate = true;
				invalidate();
				return;
			}
			time += delta;
			glove.popLeft = Math.max(0, glove.popLeft - delta);
			glove.wiggleLeft = Math.max(0, glove.wiggleLeft - delta);
			const wiggling = glove.wiggleLeft > 0 ? 1 : 0;
			const goal = glove.popLeft > 0 ? UP : PEEKING + wiggling * 0.18;
			const before = out;
			out += (goal - out) * Math.min(1, delta * SLIDE_SPEED);
			if (hand.visible && !wiggling && Math.abs(out - before) < 0.0002) return;

			const { at, turn } = places[glove.place].tail;
			hand.visible = true;
			hand.rotation.set(...turn);
			outward.set(0, 0, -1).applyEuler(hand.rotation);
			hand.rotateY(Math.sin(time * WIGGLE_SPEED) * 0.22 * wiggling);
			hand.position.set(...at).addScaledVector(outward, out * LENGTH * size);
			renderer.shadowMap.needsUpdate = true;
			invalidate();
		},
		{ autoInvalidate: false }
	);

	onDestroy(() => {
		glove.place = null;
	});
</script>

<T is={hand} dispose={false} />
