<script lang="ts">
	import { onDestroy, onMount, untrack } from 'svelte';
	import { T, useTask, useThrelte } from '@threlte/core';
	import type { IntersectionEvent } from '@threlte/extras';
	import { BoxGeometry, Group, MeshBasicMaterial } from 'three';
	import { items } from '#lib/content/items.ts';
	import { pets } from '#lib/content/pets.ts';
	import { furniture } from '#lib/content/room.ts';
	import type { Command } from '#lib/core/commands.ts';
	import { cooldownRemaining } from '#lib/core/pets.ts';
	import { effectFor } from '#lib/effects/feedback.ts';
	import { quality } from '#lib/quality/quality.svelte.ts';
	import { session } from '#lib/session/session.svelte.ts';
	import BlobShadow from './BlobShadow.svelte';
	import type { CatGeometry, EyeStyle } from './cat/geometry.ts';
	import {
		applyBreath,
		applyEating,
		applyLeap,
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
	import { burst } from './particles.ts';
	import {
		planActivity,
		planIdle,
		planLaser,
		planToYarn,
		yarnTarget,
		type Spot,
		type Step
	} from './room/plans.ts';
	import { onRoomRequest, type RoomRequest } from './room/requests.ts';
	import { laser, rollYarn, yarn } from './room/toys.ts';

	interface Pin {
		mode: Mode;
		x: number;
		y?: number;
		z: number;
		heading?: number;
		eyes?: EyeStyle;
	}

	let { geometry, pin }: { geometry: CatGeometry; pin?: Pin } = $props();

	// --- Movement ---
	const START: Spot = { x: 0.1, y: 0, z: 0.6 };
	const START_HEADING = Math.PI / 4;
	const TURN_SPEED = 9;
	const JUMP_SPEED = 3.4;
	const JUMP_MIN_SECONDS = 0.42;
	const JUMP_HEIGHT = 0.45;
	const RUN_FROM = 2;

	// --- Model ---
	const MODEL_SCALE = 1.95;
	const HIT_WIDTH = 0.95;
	const HIT_HEIGHT = 1.15;
	const RUG_LIFT = 0.075;
	const RUG_REACH = 1.75;
	const RUG_Z = 0.35;

	// --- Feedback heights ---
	const HEART_Y = 1.2;
	const POP_Y = 0.55;

	const cat = pets[0];
	const { invalidate } = useThrelte();

	// --- Model parts ---
	const rig = buildCatRig(untrack(() => geometry));
	const root = new Group();
	const turn = new Group();
	const shadow = new Group();
	turn.scale.setScalar(MODEL_SCALE);

	// --- Hit box ---
	const hitGeometry = new BoxGeometry(HIT_WIDTH, HIT_HEIGHT, HIT_WIDTH);
	const hitMaterial = new MeshBasicMaterial();

	// --- State ---
	const at: Spot = { ...START };
	let steps: Step[] = [];
	let mode: Mode = 'sit';
	let eyes: EyeStyle = 'happy';
	let heading = START_HEADING;
	let headingGoal = START_HEADING;
	let stayed = 0;
	let eating = 0;
	let running = false;
	let leap: { from: Spot; progress: number; seconds: number } | null = null;
	let pinned = false;

	// --- Animation state ---
	const pose = createPose();
	const weights: Triple = [0, 1, 0];
	let time = 0;
	let walkPhase = 0;
	let blinkAt = between(BLINK_MIN_SECONDS, BLINK_MAX_SECONDS);
	let purrProgress: number | null = null;
	let ambientShown = true;
	let stale = true;

	function between(min: number, max: number): number {
		return min + Math.random() * (max - min);
	}

	function face(x: number, z: number) {
		if (Math.hypot(x - at.x, z - at.z) > 0.01) headingGoal = Math.atan2(x - at.x, z - at.z);
	}

	// --- Plans ---
	// A cat that is up on something hops down before it does the next thing.
	function start(plan: Step[], keepLaser = false) {
		if (!keepLaser) laser.on = false;
		stayed = 0;
		steps = plan;
		if (at.y <= 0.02 || leap !== null) return;
		const first = plan.find((step) => step.type === 'move');
		if (first?.type === 'move') steps = [{ type: 'jump', to: first.to }, ...plan];
	}

	function request(event: RoomRequest) {
		if (pinned || leap !== null) return;
		if (event.type === 'laser') {
			laser.x = event.x;
			laser.z = event.z;
			laser.on = true;
			start(planLaser(at, event), true);
			return;
		}
		const definition = furniture.find((entry) => entry.id === event.id);
		if (definition === undefined) return;
		start(planActivity(definition.activity, at, [{ type: 'reward', id: definition.id }]));
	}

	function reward(id: string) {
		const definition = furniture.find((entry) => entry.id === id);
		const pet = session.state?.pets[cat.id];
		if (definition === undefined || pet === undefined) return;
		if (cooldownRemaining(pet, definition.kind, session.gameTime) > 0) return;
		session.send({ type: 'use', petId: cat.id, furnitureId: id });
	}

	// --- Frame steps ---
	function stepPlan(delta: number) {
		eating = 0;
		running = false;
		if (pinned) return;
		if (steps.length === 0) start(planIdle(at, Math.random));
		const step = steps[0];
		switch (step.type) {
			case 'move':
				move(step.to, step.speed, delta);
				return;
			case 'jump':
				jump(step.to, delta);
				return;
			case 'stay':
				mode = step.mode;
				eyes = step.eyes ?? 'happy';
				if (step.face) face(step.face.x, step.face.z);
				stayed += delta;
				if (step.eating) eating = ease(Math.min(1, stayed * 3, (step.seconds - stayed) * 3));
				if (stayed >= step.seconds) next();
				return;
			case 'kick': {
				const reach = Math.hypot(yarn.x - at.x, yarn.z - at.z);
				if (reach > 0.75) {
					steps = [...planToYarn(at, yarn), { type: 'jump', to: besideYarn() }, ...steps];
					return;
				}
				const target = yarnTarget(Math.random);
				face(target.x, target.z);
				rollYarn(target.x, target.z);
				burst('toy', yarn.x, POP_Y, yarn.z);
				next();
				steps = [
					{ type: 'stay', mode: 'sit', seconds: 0.75, face: target, eyes: 'open' },
					...steps
				];
				return;
			}
			case 'laserOff':
				laser.on = false;
				next();
				return;
			case 'reward':
				reward(step.id);
				next();
		}
	}

	function besideYarn(): Spot {
		const away = Math.hypot(at.x - yarn.x, at.z - yarn.z) || 1;
		const gap = Math.min(0.5, away) / away;
		return { x: yarn.x + (at.x - yarn.x) * gap, y: 0, z: yarn.z + (at.z - yarn.z) * gap };
	}

	function next() {
		steps = steps.slice(1);
		stayed = 0;
	}

	function move(to: Spot, speed: number, delta: number) {
		mode = 'walk';
		running = speed > RUN_FROM;
		eyes = running ? 'open' : 'happy';
		face(to.x, to.z);
		const distance = Math.hypot(to.x - at.x, to.z - at.z);
		const length = speed * delta;
		if (distance <= length) {
			Object.assign(at, to);
			next();
			return;
		}
		at.x += ((to.x - at.x) / distance) * length;
		at.z += ((to.z - at.z) / distance) * length;
		at.y += (to.y - at.y) * Math.min(1, length / distance);
	}

	function jump(to: Spot, delta: number) {
		mode = 'walk';
		eyes = 'open';
		if (leap === null) {
			const reach = Math.hypot(to.x - at.x, to.y - at.y, to.z - at.z);
			leap = {
				from: { ...at },
				progress: 0,
				seconds: Math.max(JUMP_MIN_SECONDS, reach / JUMP_SPEED)
			};
			face(to.x, to.z);
		}
		leap.progress = Math.min(1, leap.progress + delta / leap.seconds);
		const t = leap.progress;
		at.x = leap.from.x + (to.x - leap.from.x) * t;
		at.z = leap.from.z + (to.z - leap.from.z) * t;
		at.y = leap.from.y + (to.y - leap.from.y) * t + 4 * t * (1 - t) * JUMP_HEIGHT;
		if (t < 1) return;
		Object.assign(at, to);
		leap = null;
		next();
	}

	function stepHeading(delta: number): boolean {
		const apart = Math.atan2(Math.sin(headingGoal - heading), Math.cos(headingGoal - heading));
		if (Math.abs(apart) < 0.001) return false;
		heading += apart * Math.min(1, delta * TURN_SPEED);
		return true;
	}

	function stepProgress(progress: number | null, delta: number, seconds: number): number | null {
		if (progress === null) return null;
		const reached = progress + delta / seconds;
		return reached >= 1 ? null : reached;
	}

	function stepBlink(): number {
		const progress = (time - blinkAt) / BLINK_SECONDS;
		if (progress >= 1) blinkAt = time + between(BLINK_MIN_SECONDS, BLINK_MAX_SECONDS);
		return blinkOpenness(progress);
	}

	function rugLift(): number {
		return Math.hypot(at.x, at.z - RUG_Z) < RUG_REACH ? RUG_LIFT : 0;
	}

	useTask(
		(delta) => {
			time += delta;
			const ambient = quality.effectsDensity > 0;
			const purring = purrProgress !== null;
			purrProgress = stepProgress(purrProgress, delta, PURR_SECONDS);
			stepPlan(delta);
			const turning = stepHeading(delta);
			if (mode === 'walk' && eating === 0)
				walkPhase += delta * WALK_CYCLE_SPEED * (running ? 1.6 : 1);
			const blending = stepWeights(weights, mode, delta);
			const blink = stepBlink();
			const moving =
				mode === 'walk' || blending || turning || blink < 1 || purring || ambient !== ambientShown;
			if (!moving && !ambient && !stale) return;
			ambientShown = ambient;
			stale = false;

			mixPoses(pose, weights);
			const sleep = ease(weights[MODES.indexOf('sleep')]);
			const walking = ease(weights[MODES.indexOf('walk')]);
			if (leap !== null) applyLeap(pose, leap.progress);
			else if (eating > 0) applyEating(pose, time, eating);
			else applyWalk(pose, walkPhase, pinned ? 0 : walking);
			if (ambient) {
				applyBreath(pose, time, sleep);
				applyTailSway(pose, time, sleep);
			}
			applyPose(rig, pose, blink, purrProgress === null ? 0 : purrSquash(purrProgress), eyes);

			const lift = at.y <= 0.02 ? rugLift() : 0;
			root.position.set(at.x, at.y + lift, at.z);
			turn.rotation.y = heading;
			shadow.rotation.y = heading;
			shadow.visible = leap === null;
			shadow.scale.set(pose.shadow[0] * MODEL_SCALE, 1, pose.shadow[2] * MODEL_SCALE);
			invalidate();
		},
		{ autoInvalidate: false }
	);

	// --- Feedback ---
	function purr() {
		purrProgress = 0;
		burst('stroke', root.position.x, root.position.y + HEART_Y, root.position.z);
	}

	function react(command: Command) {
		if (command.type !== 'stroke' && command.type !== 'give' && command.type !== 'use') return;
		if (command.petId !== cat.id) return;
		const effect = effectFor(command, items);
		if (effect === 'stroke') purr();
		else if (effect !== null)
			burst(effect, root.position.x, root.position.y + POP_Y, root.position.z);
	}

	// --- Tap ---
	function tap(event: IntersectionEvent<MouseEvent>) {
		event.stopPropagation();
		purr();
		if (pinned) return;
		const pet = session.state?.pets[cat.id];
		if (pet === undefined || cooldownRemaining(pet, 'stroke', session.gameTime) > 0) return;
		session.send({ type: 'stroke', petId: cat.id });
	}

	onMount(() => {
		if (pin === undefined) {
			steps = [{ type: 'stay', mode: 'sit', seconds: 6 }];
			const stopCommands = session.onCommand(react);
			const stopRequests = onRoomRequest(request);
			return () => {
				stopCommands();
				stopRequests();
			};
		}
		pinned = true;
		mode = pin.mode;
		eyes = pin.eyes ?? 'happy';
		Object.assign(at, { x: pin.x, y: pin.y ?? 0, z: pin.z });
		heading = pin.heading ?? 0;
		headingGoal = heading;
		weights.fill(0);
		weights[MODES.indexOf(mode)] = 1;
		stale = true;
	});

	onDestroy(() => {
		laser.on = false;
		hitGeometry.dispose();
		hitMaterial.dispose();
	});
</script>

<T is={root} dispose={false}>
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
</T>
