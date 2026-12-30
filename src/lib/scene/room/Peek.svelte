<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import { T, useTask, useThrelte } from '@threlte/core';
	import { CircleGeometry, Group, Mesh, MeshBasicMaterial, Vector3 } from 'three';
	import { hideAndSeek } from '#lib/session/seek.svelte.ts';
	import { TAIL_SPACING, type CatGeometry } from '../cat/geometry.ts';
	import { ease } from '../cat/poses.ts';
	import { peek, PEEK_SECONDS, places } from './hiding.ts';

	// The parts of Sundae that give her away while she hides: the tail, and two eyes in the dark.
	let { geometry, scale }: { geometry: CatGeometry; scale: number } = $props();

	const SLIDE_SECONDS = 0.35;
	const TAIL_LENGTH = 0.85;
	const SWISH_SPEED = 7;
	const SWISH = 0.22;
	const EYES_SIZE = 1.35;
	const DARK = '#3a2216';
	const DARK_SIZE = [0.15, 0.09] as const;
	const BLINK_AT = 0.5;
	const BLINK_SHARE = 0.05;

	const { invalidate, renderer } = useThrelte();

	const tail = new Group();
	const eyes = new Group();
	const joints = untrack(() =>
		geometry.tail.map((segment) => new Mesh(segment, geometry.material))
	);
	const pair = untrack(() => new Mesh(geometry.eyes.open, geometry.material));
	const along = new Vector3();

	for (let index = 0; index < joints.length; index++) {
		joints[index].castShadow = true;
		joints[index].receiveShadow = true;
		if (index === 0) continue;
		joints[index].position.z = -TAIL_SPACING;
		joints[index - 1].add(joints[index]);
	}
	tail.add(joints[0]);
	tail.scale.setScalar(untrack(() => scale));
	// The eyes sit on the front of her head. They move back to the origin, just in front of the dark.
	pair.geometry.computeBoundingBox();
	pair.position.z = -(pair.geometry.boundingBox?.min.z ?? 0) + 0.004;
	const darkGeometry = new CircleGeometry(1, 32);
	const darkMaterial = new MeshBasicMaterial({ color: DARK });
	const dark = new Mesh(darkGeometry, darkMaterial);
	dark.scale.set(...DARK_SIZE, 1);
	eyes.add(pair, dark);
	eyes.rotation.order = 'YXZ';
	hide();

	let time = 0;
	// How far the tail is out. A new peek starts from here, so that it never jumps.
	let out = 0;

	function hide() {
		tail.visible = false;
		eyes.visible = false;
	}

	function stop() {
		peek.place = null;
		peek.left = 0;
		out = 0;
		hide();
		renderer.shadowMap.needsUpdate = true;
		invalidate();
	}

	useTask(
		(delta) => {
			if (peek.place === null) return;
			peek.left -= delta;
			if (peek.left <= 0 || hideAndSeek.phase !== 'seeking') {
				stop();
				return;
			}
			time += delta;
			const place = places[peek.place];
			const goal = peek.left > SLIDE_SECONDS ? peek.share : 0;
			const step = delta / SLIDE_SECONDS;
			out += Math.min(step, Math.max(-step, goal - out));
			const shown = ease(out / peek.share) * peek.share;
			const eyesOnly = place.eyes !== undefined && peek.share < 1;

			// --- Tail ---
			tail.visible = !eyesOnly;
			tail.rotation.set(...place.tail.turn);
			along.set(0, 0, 1).applyEuler(tail.rotation);
			tail.position.set(...place.tail.at).addScaledVector(along, (1 - shown) * TAIL_LENGTH);
			for (let index = 0; index < joints.length; index++) {
				joints[index].rotation.y = Math.sin(time * SWISH_SPEED - index * 0.8) * SWISH;
			}

			// --- Eyes ---
			eyes.visible = eyesOnly;
			if (place.eyes && eyesOnly) {
				dark.visible = place.eyes.dark === true;
				const blinking = Math.abs(peek.left / PEEK_SECONDS - BLINK_AT) < BLINK_SHARE / 2;
				const size = scale * EYES_SIZE;
				eyes.position.set(...place.eyes.at);
				eyes.rotation.set(...place.eyes.turn);
				eyes.scale.set(size, size * Math.max(0.02, blinking ? 0.1 : ease(out / peek.share)), size);
			}
			renderer.shadowMap.needsUpdate = true;
			invalidate();
		},
		{ autoInvalidate: false }
	);

	onDestroy(() => {
		peek.place = null;
		darkGeometry.dispose();
		darkMaterial.dispose();
	});
</script>

<T is={tail} dispose={false} />
<T is={eyes} dispose={false} />
