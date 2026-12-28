<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { T, useTask, useThrelte } from '@threlte/core';
	import type { IntersectionEvent } from '@threlte/extras';
	import {
		BoxGeometry,
		DoubleSide,
		Group,
		Mesh,
		MeshBasicMaterial,
		Shape,
		ShapeGeometry
	} from 'three';
	import { tokens } from '#lib/assets/tokens.ts';
	import { island } from '#lib/content/island.ts';
	import { pets } from '#lib/content/pets.ts';
	import { plots } from '#lib/content/plots.ts';
	import { shop } from '#lib/content/shop.ts';
	import { stall } from '#lib/content/stall.ts';
	import { tileToWorld, type Tile } from '#lib/core/grid.ts';
	import { quality } from '#lib/quality/quality.svelte.ts';
	import { session } from '#lib/session/session.svelte.ts';
	import BlobShadow from './BlobShadow.svelte';
	import { buildCatGeometry } from './cat/geometry.ts';
	import {
		applyBreath,
		applyTailSway,
		applyWalk,
		BLINK_MAX_SECONDS,
		BLINK_MIN_SECONDS,
		BLINK_SECONDS,
		blinkOpenness,
		createPose,
		ease,
		mixPoses,
		MODES,
		PURR_SECONDS,
		purrSquash,
		stepWeights,
		WALK_CYCLE_SPEED,
		type Mode,
		type Triple
	} from './cat/poses.ts';
	import { applyPose, buildCatRig } from './cat/rig.ts';

	interface Pin {
		mode: Mode;
		column: number;
		row: number;
		heading?: number;
	}

	let { pin }: { pin?: Pin } = $props();

	// --- Behaviour ---
	const ROAM_TILES = 2;
	const WALK_SPEED = 0.6;
	const PATH_STEP = 0.25;
	const SIT_MIN_MS = 4000;
	const SIT_MAX_MS = 8000;
	const SLEEP_MIN_MS = 10_000;
	const SLEEP_MAX_MS = 20_000;
	const SLEEP_CHANCE = 0.3;

	// --- Model ---
	const MODEL_SCALE = 1.4;
	const HIT_WIDTH = 0.95;
	const HIT_HEIGHT = 0.8;

	// --- Heart ---
	const HEART_MS = 1000;
	const HEART_SIZE = 0.22;
	const HEART_Y = 0.85;
	const HEART_RISE = 0.35;
	const HEART_FACING = Math.PI / 4;
	const HEART_TILT = -Math.PI / 4;

	const cat = pets[0];
	const size = island.tileSize;
	const { invalidate } = useThrelte();

	// --- Model parts ---
	const catGeometry = buildCatGeometry();
	const rig = buildCatRig(catGeometry);
	const root = new Group();
	const turn = new Group();
	const shadow = new Group();
	turn.scale.setScalar(MODEL_SCALE);
	shadow.scale.setScalar(MODEL_SCALE);

	// --- Hit box ---
	const hitGeometry = new BoxGeometry(HIT_WIDTH, HIT_HEIGHT, HIT_WIDTH);
	const hitMaterial = new MeshBasicMaterial();

	// --- Heart parts ---
	const heartShape = new Shape();
	heartShape.moveTo(0, -0.5);
	heartShape.bezierCurveTo(-0.9, 0.1, -0.5, 0.75, 0, 0.3);
	heartShape.bezierCurveTo(0.5, 0.75, 0.9, 0.1, 0, -0.5);
	const heartGeometry = new ShapeGeometry(heartShape);
	const heartMaterial = new MeshBasicMaterial({ color: tokens.heart, side: DoubleSide });
	const heart = new Group();
	const heartMesh = new Mesh(heartGeometry, heartMaterial);
	heart.rotation.y = HEART_FACING;
	heartMesh.rotation.x = HEART_TILT;
	heart.visible = false;
	heart.add(heartMesh);

	// --- Roam tiles ---
	function key(tile: Tile): string {
		return `${tile.column},${tile.row}`;
	}

	const blocked = new Set([...plots.map((plot) => plot.tile), stall.tile, shop.tile].map(key));
	const roamTiles: Tile[] = [];
	for (
		let column = cat.homeTile.column - ROAM_TILES;
		column <= cat.homeTile.column + ROAM_TILES;
		column++
	) {
		for (let row = cat.homeTile.row - ROAM_TILES; row <= cat.homeTile.row + ROAM_TILES; row++) {
			const tile = { column, row };
			const inside = column >= 0 && column < island.columns && row >= 0 && row < island.rows;
			if (inside && !blocked.has(key(tile))) roamTiles.push(tile);
		}
	}

	function pathClear(from: Tile, to: Tile): boolean {
		const distance = Math.hypot(to.column - from.column, to.row - from.row);
		const steps = Math.ceil(distance / PATH_STEP);
		for (let step = 1; step < steps; step++) {
			const t = step / steps;
			const tile = {
				column: Math.round(from.column + (to.column - from.column) * t),
				row: Math.round(from.row + (to.row - from.row) * t)
			};
			if (blocked.has(key(tile))) return false;
		}
		return true;
	}

	// --- State ---
	let mode: Mode = 'sit';
	let column = cat.homeTile.column;
	let row = cat.homeTile.row;
	let heading = 0;
	let pinned = false;
	let target: Tile | null = null;
	let restTimer: ReturnType<typeof setTimeout> | undefined;

	// --- Animation state ---
	const pose = createPose();
	const weights: Triple = [0, 1, 0];
	let time = 0;
	let walkPhase = 0;
	let blinkAt = between(BLINK_MIN_SECONDS, BLINK_MAX_SECONDS);
	let purrProgress: number | null = null;
	let heartProgress: number | null = null;
	let ambientShown = true;
	let stale = true;

	function between(min: number, max: number): number {
		return min + Math.random() * (max - min);
	}

	function rest(next: 'sit' | 'sleep') {
		clearTimeout(restTimer);
		target = null;
		mode = next;
		const duration =
			next === 'sit' ? between(SIT_MIN_MS, SIT_MAX_MS) : between(SLEEP_MIN_MS, SLEEP_MAX_MS);
		restTimer = setTimeout(walk, duration);
	}

	function walk() {
		const here = { column, row };
		const options = roamTiles.filter(
			(tile) => (tile.column !== column || tile.row !== row) && pathClear(here, tile)
		);
		if (options.length === 0) {
			rest('sit');
			return;
		}
		target = options[Math.floor(Math.random() * options.length)];
		heading = Math.atan2(target.column - column, target.row - row);
		mode = 'walk';
	}

	// --- Frame steps ---
	function stepRoam(delta: number) {
		if (mode !== 'walk' || target === null) return;
		const columns = target.column - column;
		const rows = target.row - row;
		const distance = Math.hypot(columns, rows);
		const step = WALK_SPEED * delta;
		if (distance <= step) {
			column = target.column;
			row = target.row;
			rest(Math.random() < SLEEP_CHANCE ? 'sleep' : 'sit');
			return;
		}
		column += (columns / distance) * step;
		row += (rows / distance) * step;
	}

	function stepProgress(progress: number | null, delta: number, seconds: number): number | null {
		if (progress === null) return null;
		const next = progress + delta / seconds;
		return next >= 1 ? null : next;
	}

	function stepBlink(): number {
		const progress = (time - blinkAt) / BLINK_SECONDS;
		if (progress >= 1) blinkAt = time + between(BLINK_MIN_SECONDS, BLINK_MAX_SECONDS);
		return blinkOpenness(progress);
	}

	function showHeart() {
		heart.visible = heartProgress !== null;
		if (heartProgress === null) return;
		heart.position.y = HEART_Y + HEART_RISE * heartProgress;
		heartMesh.scale.setScalar(HEART_SIZE * (1 - heartProgress * heartProgress));
	}

	useTask(
		(delta) => {
			time += delta;
			const ambient = quality.motion.ambient;
			const purring = purrProgress !== null;
			const hearting = heartProgress !== null;
			purrProgress = stepProgress(purrProgress, delta, PURR_SECONDS);
			heartProgress = stepProgress(heartProgress, delta, HEART_MS / 1000);
			stepRoam(delta);
			if (mode === 'walk') walkPhase += delta * WALK_CYCLE_SPEED;
			const blending = stepWeights(weights, mode, delta);
			const blink = stepBlink();
			const moving =
				mode === 'walk' || blending || blink < 1 || purring || hearting || ambient !== ambientShown;
			if (!moving && !ambient && !stale) return;
			ambientShown = ambient;
			stale = false;

			mixPoses(pose, weights);
			const sleep = ease(weights[MODES.indexOf('sleep')]);
			applyWalk(pose, walkPhase, ease(weights[MODES.indexOf('walk')]));
			if (ambient) {
				applyBreath(pose, time, sleep);
				applyTailSway(pose, time, sleep);
			}
			applyPose(rig, pose, blink, purrProgress === null ? 0 : purrSquash(purrProgress));

			const place = tileToWorld(island, { column, row });
			root.position.set(place.x, 0, place.z);
			turn.rotation.y = heading;
			shadow.rotation.y = heading;
			shadow.scale.set(pose.shadow[0] * MODEL_SCALE, 1, pose.shadow[2] * MODEL_SCALE);
			showHeart();
			invalidate();
		},
		{ autoInvalidate: false }
	);

	// --- Tap ---
	function tap(event: IntersectionEvent<MouseEvent>) {
		event.stopPropagation();
		if (pinned) {
			purrProgress = 0;
			heartProgress = 0;
			return;
		}
		rest('sit');
		const result = session.send({ type: 'stroke', petId: cat.id });
		if (result?.ok) {
			purrProgress = 0;
			heartProgress = 0;
		}
	}

	onMount(() => {
		if (pin === undefined) {
			rest('sit');
			return;
		}
		pinned = true;
		mode = pin.mode;
		column = pin.column;
		row = pin.row;
		heading = pin.heading ?? 0;
		weights.fill(0);
		weights[MODES.indexOf(mode)] = 1;
		stale = true;
	});

	onDestroy(() => {
		clearTimeout(restTimer);
		catGeometry.dispose();
		for (const geometry of [hitGeometry, heartGeometry]) geometry.dispose();
		for (const material of [hitMaterial, heartMaterial]) material.dispose();
	});
</script>

<T is={root} scale={size} dispose={false}>
	<!-- Hit box -->
	<T.Mesh
		geometry={hitGeometry}
		material={hitMaterial}
		position.y={HIT_HEIGHT / 2}
		visible={false}
		dispose={false}
		onclick={tap}
	/>

	<!-- Shadow -->
	<T is={shadow} dispose={false}>
		<BlobShadow radius={1} />
	</T>

	<!-- Model -->
	<T is={turn} dispose={false}>
		<T is={rig.model} dispose={false} />
	</T>

	<!-- Heart -->
	<T is={heart} dispose={false} />
</T>
