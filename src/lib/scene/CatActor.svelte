<script lang="ts">
	import { onDestroy, onMount, untrack } from 'svelte';
	import { T, useTask, useThrelte } from '@threlte/core';
	import type { IntersectionEvent } from '@threlte/extras';
	import { BoxGeometry, Group, MeshBasicMaterial } from 'three';
	import { items } from '#lib/content/items.ts';
	import { pets } from '#lib/content/pets.ts';
	import {
		furniture,
		games,
		HIDE_AND_SEEK,
		type HidingPlaceId,
		type RewardDefinition
	} from '#lib/content/room.ts';
	import type { Command } from '#lib/core/commands.ts';
	import { cooldownRemaining } from '#lib/core/pets.ts';
	import type { SeekEvent } from '#lib/core/seek.ts';
	import { addStroke, createPetting } from '#lib/core/petting.ts';
	import { effectFor } from '#lib/effects/feedback.ts';
	import { quality } from '#lib/quality/quality.svelte.ts';
	import { hideAndSeek } from '#lib/session/seek.svelte.ts';
	import { session } from '#lib/session/session.svelte.ts';
	import type { CatGeometry, EyeStyle } from './cat/geometry.ts';
	import {
		applyBreath,
		applyChomp,
		applyCrouch,
		applyEating,
		applyFlick,
		applyLeap,
		applySniff,
		applyTailSway,
		applyTuck,
		applyWalk,
		BLINK_MAX_SECONDS,
		BLINK_MIN_SECONDS,
		BLINK_SECONDS,
		blinkOpenness,
		CHOMP_SECONDS,
		chompAt,
		createPose,
		ease,
		FLICK_SECONDS,
		mixPoses,
		MODES,
		PURR_SECONDS,
		purrSquash,
		stepWeights,
		WALK_CYCLE_SPEED,
		type Mode,
		type Weights
	} from './cat/poses.ts';
	import { stepHand } from './cat/hand.ts';
	import { applyPose, buildCatRig } from './cat/rig.ts';
	import { burst } from './particles.ts';
	import Glove from './room/Glove.svelte';
	import {
		glove,
		PIVOTS,
		places,
		room,
		shake,
		showPeek,
		tuckGlove,
		wiggleGlove
	} from './room/hiding.ts';
	import Peek from './room/Peek.svelte';
	import {
		CAT_RADIUS,
		FRONT,
		planActivity,
		planCaught,
		planDash,
		planDistraction,
		planIdle,
		planLaser,
		planOut,
		planRest,
		planSearch,
		planToYarn,
		planWait,
		type Spot,
		type Step
	} from './room/plans.ts';
	import { onRoomRequest, type RoomRequest } from './room/requests.ts';
	import { rugHeight } from './room/rug.ts';
	import { cat as walker, CAT_TARGET, kickYarn, laser, yarn, YARN_RADIUS } from './room/toys.ts';

	interface Pin {
		mode: Mode;
		x: number;
		y?: number;
		z: number;
		heading?: number;
		eyes?: EyeStyle;
	}

	interface Leap {
		from: Spot;
		crouch: number;
		time: number;
		seconds: number;
		launch: number;
	}

	let { geometry, pin }: { geometry: CatGeometry; pin?: Pin } = $props();

	// --- Movement ---
	const START: Spot = { x: 0.1, y: 0, z: 0.6 };
	const START_HEADING = Math.PI / 4;
	const TURN_SPEED = 9;
	const ACCELERATION = 7;
	const TURN_SLOWDOWN = 0.25;

	// --- Jumping ---
	const GRAVITY = 9;
	const HOP = 0.32;
	const CLEARANCE = 0.4;
	const LEDGE = 0.4;
	const BOX_RIM = 0.95;
	const CROUCH_SECONDS = 0.22;
	const LAND_SECONDS = 0.24;

	// --- Yarn ---
	const PAW_REACH = CAT_RADIUS + YARN_RADIUS + 0.06;
	const KICK_REACH = PAW_REACH + 0.25;
	const KICK_SPEED = 3.4;
	const MAX_CHASES = 12;

	// --- Model ---
	const MODEL_SCALE = 1.95;
	const HIT_WIDTH = 0.95;
	const HIT_HEIGHT = 1.15;
	const IDLE_SHADOW_FRAMES = 3;
	const TUCK_SPEED = 6;

	// --- Petting ---
	const PAT_SECONDS = 0.75;

	// --- Hide-and-seek ---
	const FAR_BELOW = -50;
	const APPEAR_SECONDS = 0.24;
	const GLIMPSE_SECONDS = 0.9;
	const CUDDLE_SECONDS = 2.4;
	const CRUNCH_SECONDS = 0.62;
	const rewards: RewardDefinition[] = [...furniture, ...games];

	// --- Feedback heights ---
	const HEART_Y = 1.2;
	const POP_Y = 0.55;

	const cat = pets[0];
	const { invalidate, renderer } = useThrelte();

	// --- Model parts ---
	const rig = buildCatRig(untrack(() => geometry));
	const root = new Group();
	const turn = new Group();
	turn.scale.setScalar(MODEL_SCALE);

	// --- Hit box ---
	const hitGeometry = new BoxGeometry(HIT_WIDTH, HIT_HEIGHT, HIT_WIDTH);
	const hitMaterial = new MeshBasicMaterial();

	// --- State ---
	const at: Spot = { ...START };
	let steps: Step[] = [];
	let mode: Mode = 'sit';
	let eyes: EyeStyle = 'open';
	let heading = START_HEADING;
	let headingGoal = START_HEADING;
	let stayed = 0;
	let eating = 0;
	let sniffing = 0;
	let heard = false;
	let crunches = 0;
	let chomping = 0;
	let nibbled = false;
	let kissed = false;
	let petting = createPetting();
	let patLeft = 0;
	let flickLeft = 0;
	let speed = 0;
	let tucked = false;
	let tuck = 0;
	let chases = 0;
	let landing = 0;
	let leap: Leap | null = null;
	let waiting: RoomRequest | null = null;
	let shadowFrame = 0;
	let pinned = false;
	let away = false;
	let appear = 1;
	let glimpseLeft = 0;

	// --- Animation state ---
	const pose = createPose();
	const weights: Weights = MODES.map((name) => (name === 'sit' ? 1 : 0));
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
	function start(plan: Step[], keepLaser = false) {
		if (!keepLaser) laser.on = false;
		stayed = 0;
		heard = false;
		crunches = 0;
		chases = 0;
		steps = plan;
	}

	function request(event: RoomRequest) {
		if (pinned) return;
		if (away) {
			look(event);
			return;
		}
		if (hideAndSeek.phase === 'choosing') {
			if (event.type === 'furniture') hideAndSeek.hideIn(event.id);
			return;
		}
		if (hideAndSeek.phase === 'sought' && event.type === 'furniture') {
			hideAndSeek.knock(event.id);
			return;
		}
		// A cat in the air lands first.
		if (leap !== null) {
			waiting = event;
			return;
		}
		if (event.type === 'laser') {
			laser.x = event.x;
			laser.z = event.z;
			laser.on = true;
			session.play('laser');
			const sought = hideAndSeek.phase === 'sought';
			start(sought ? planDistraction(at, event) : planLaser(at, event), true);
			return;
		}
		const definition = furniture.find((entry) => entry.id === event.id);
		if (definition === undefined) return;
		start(planActivity(definition.activity, at, [{ type: 'reward', id: definition.id }]));
	}

	function reward(id: string) {
		const definition = rewards.find((entry) => entry.id === id);
		const pet = session.state?.pets[cat.id];
		if (definition === undefined || pet === undefined) return;
		if (cooldownRemaining(pet, definition.kind, session.gameTime) > 0) return;
		session.send({ type: 'use', petId: cat.id, furnitureId: id });
	}

	// --- Hide-and-seek ---
	function look(event: RoomRequest) {
		if (event.type === 'furniture') {
			hideAndSeek.guess(event.id);
			return;
		}
		laser.x = event.x;
		laser.z = event.z;
		laser.on = true;
		glimpseLeft = GLIMPSE_SECONDS;
		session.play('laser');
		hideAndSeek.tempt();
	}

	// Drops what she does for a new plan. A cat in the air lands first.
	function turnTo(step: Step) {
		waiting = null;
		laser.on = false;
		if (leap === null) start([step]);
		else steps = [steps[0], step];
	}

	function dash() {
		waiting = null;
		laser.on = false;
		if (leap !== null) steps = steps.slice(0, 1);
		else start(planDash(at, Math.random));
	}

	function search(first: boolean) {
		const place = hideAndSeek.route.at(0);
		if (hideAndSeek.phase !== 'sought' || place === undefined) next();
		else start(planSearch(at, place as HidingPlaceId, first));
	}

	// The glove comes out of its hiding place and pets her.
	function catchPlayer(place: HidingPlaceId) {
		glove.place = null;
		room.boxShut = false;
		petting = createPetting();
		patLeft = CUDDLE_SECONDS;
		purrProgress = 0;
		rustle(place);
		session.play('found');
		answer();
		burst('stroke', root.position.x, root.position.y + HEART_Y, root.position.z);
		start(planCaught([{ type: 'reward', id: HIDE_AND_SEEK }]));
	}

	// A meow after the little tune, and a purr after that.
	function answer() {
		setTimeout(() => session.play('meow'), 350);
		setTimeout(() => session.play('purr'), 1300);
	}

	function rustle(place: HidingPlaceId) {
		shake(place);
		session.play(places[place].sound);
	}

	function hide() {
		away = true;
		room.boxShut = true;
		leap = null;
		waiting = null;
		steps = [];
		chomping = 0;
		patLeft = 0;
		speed = 0;
		landing = 0;
		petting = createPetting();
		walker.at = null;
		root.visible = false;
		// Out of reach of the taps, which are for her hiding place now.
		root.position.y = FAR_BELOW;
		renderer.shadowMap.needsUpdate = true;
		invalidate();
	}

	function comeOut(id: HidingPlaceId) {
		const { inside, exit } = places[id];
		away = false;
		appear = 0;
		room.boxShut = false;
		laser.on = false;
		Object.assign(at, inside);
		face(exit.x, exit.z);
		heading = headingGoal;
		root.visible = true;
		rustle(id);
		burst('toy', inside.x, inside.y + POP_Y, inside.z);
		session.play('found');
		answer();
		start(planOut(id, [{ type: 'reward', id: HIDE_AND_SEEK }]));
	}

	function onSeek(event: SeekEvent) {
		switch (event.type) {
			case 'wait':
				turnTo({ type: 'wait' });
				return;
			case 'relax':
				turnTo({ type: 'stay', mode: 'sit', seconds: 2 });
				return;
			case 'tuck':
				room.boxShut = true;
				tuckGlove(event.place as HidingPlaceId);
				rustle(event.place as HidingPlaceId);
				return;
			case 'wiggle':
				wiggleGlove();
				rustle(event.place as HidingPlaceId);
				return;
			case 'search':
				turnTo({ type: 'search', first: event.first });
				return;
			case 'caught':
				catchPlayer(event.place as HidingPlaceId);
				return;
			case 'count':
				if (event.number <= 3) session.play(`count-${event.number as 1 | 2 | 3}`);
				return;
			case 'dash':
				dash();
				return;
			case 'hide':
				hide();
				return;
			case 'meow':
				session.play('meow');
				return;
			case 'rustle':
				rustle(event.place as HidingPlaceId);
				return;
			case 'peek':
				showPeek(event.place as HidingPlaceId, event.share);
				session.play(places[event.place as HidingPlaceId].sound);
				return;
			case 'empty': {
				shake(event.place);
				session.play('empty');
				const spot = event.place === 'yarn' ? [yarn.x, 0, yarn.z] : PIVOTS[event.place];
				if (spot) burst('feed', spot[0], POP_Y, spot[2]);
				return;
			}
			case 'out':
				comeOut(event.place as HidingPlaceId);
		}
	}

	// --- Frame steps ---
	function stepPlan(delta: number) {
		eating = 0;
		sniffing = 0;
		chomping = 0;
		if (pinned) return;
		tucked = false;
		if (steps.length === 0) start(planIdle(at, yarn, Math.random));
		const step = steps[0];
		switch (step.type) {
			case 'move':
				tucked = step.tucked ?? false;
				move(step.to, step.speed, delta);
				return;
			case 'jump':
				jump(step.to, delta);
				return;
			case 'stay':
				mode = step.mode;
				eyes = step.eyes ?? 'open';
				tucked = step.tucked ?? false;
				speed = 0;
				if (step.face) face(step.face.x, step.face.z);
				stayed += delta;
				if (step.eating) {
					eating = ease(Math.min(1, stayed * 3, (step.seconds - stayed) * 3));
					crunch(step.seconds);
				}
				if (step.sniffing) {
					sniffing = ease(Math.min(1, stayed * 4, (step.seconds - stayed) * 4));
					if (!heard && stayed > 0.35) session.play('sniff');
					heard ||= stayed > 0.35;
				}
				if (step.chomping) chomp(stayed / step.seconds);
				if (stayed >= step.seconds) next();
				return;
			case 'kick':
				kick();
				return;
			case 'rest':
				start(planRest(at, yarn));
				return;
			case 'wait':
				start(planWait(at));
				return;
			case 'search':
				search(step.first ?? false);
				return;
			case 'searched':
				next();
				hideAndSeek.searched(step.place);
				return;
			case 'laserOff':
				laser.on = false;
				next();
				return;
			case 'reward':
				reward(step.id);
				next();
		}
	}

	function crunch(seconds: number) {
		const due = Math.floor((stayed - 0.4) / CRUNCH_SECONDS) + 1;
		if (due <= crunches || stayed > seconds - 0.5) return;
		crunches = due;
		session.play('crunch');
	}

	// Can she sit up here and look at the hand? Not in the air, and not in the tunnel.
	function canChomp(): boolean {
		if (leap !== null || steps[0]?.type === 'jump') return false;
		return !tucked || mode === 'sit';
	}

	function startChomp() {
		petting = createPetting();
		nibbled = false;
		kissed = false;
		patLeft = 0;
		flickLeft = 0;
		stayed = 0;
		const flat = mode === 'sploot';
		steps = [
			{
				type: 'stay',
				mode: flat ? 'sploot' : 'sit',
				seconds: CHOMP_SECONDS,
				face: flat ? undefined : FRONT,
				tucked,
				chomping: true
			},
			...steps
		];
	}

	function chomp(progress: number) {
		chomping = Math.min(1, progress);
		const { nibbling, leave } = chompAt(chomping);
		if (nibbling) eyes = 'happy';
		if (nibbling && !nibbled) {
			nibbled = true;
			for (let bite = 0; bite < 4; bite++) setTimeout(() => session.play('nibble'), bite * 350);
		}
		// A love bite: she means it kindly.
		if (leave > 0 && !kissed) {
			kissed = true;
			burst('stroke', root.position.x, root.position.y + HEART_Y, root.position.z);
		}
	}

	function kick() {
		const away = Math.hypot(yarn.x - at.x, yarn.z - at.z);
		if (away > KICK_REACH && chases < MAX_CHASES) {
			chases++;
			const chase = planToYarn(at, yarn, PAW_REACH);
			if (chase.length > 0) {
				steps = [...chase, ...steps];
				return;
			}
		}
		next();
		if (away > KICK_REACH * 1.5) return;
		// Bats it forward and a little to one side.
		const turned = Math.atan2(yarn.x - at.x, yarn.z - at.z) + between(-0.6, 0.6);
		face(yarn.x, yarn.z);
		session.play('nibble');
		kickYarn(Math.sin(turned) * KICK_SPEED, Math.cos(turned) * KICK_SPEED);
		burst('toy', yarn.x, POP_Y, yarn.z);
		steps = [{ type: 'stay', mode: 'sit', seconds: 0.55 }, ...steps];
	}

	function next() {
		steps = steps.slice(1);
		stayed = 0;
		heard = false;
		crunches = 0;
	}

	function headingGap(): number {
		return Math.atan2(Math.sin(headingGoal - heading), Math.cos(headingGoal - heading));
	}

	function move(to: Spot, goal: number, delta: number) {
		mode = 'walk';
		eyes = 'open';
		face(to.x, to.z);
		// Slows down in a turn, so that she walks the way she looks.
		const wanted = goal * Math.max(TURN_SLOWDOWN, Math.cos(headingGap()));
		const change = ACCELERATION * delta;
		speed += Math.min(change, Math.max(-change * 2, wanted - speed));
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

	// Leaves with the speed that takes her over the edge, then falls onto the landing spot.
	function jump(to: Spot, delta: number) {
		mode = 'walk';
		speed = 0;
		if (leap === null) {
			const drop = Math.abs(to.y - at.y);
			const highest = Math.max(at.y, to.y);
			const boxed = drop > 0.02 && drop < 0.3;
			const top = boxed ? BOX_RIM : highest + (drop < 0.3 ? HOP : CLEARANCE);
			const launch = Math.sqrt(2 * GRAVITY * (top - at.y));
			const fall = Math.sqrt((2 * (top - to.y)) / GRAVITY);
			leap = { from: { ...at }, crouch: 0, time: 0, seconds: launch / GRAVITY + fall, launch };
			face(to.x, to.z);
		}
		if (leap.crouch < 1) {
			leap.crouch = Math.min(1, leap.crouch + delta / CROUCH_SECONDS);
			return;
		}
		leap.time = Math.min(leap.seconds, leap.time + delta);
		const t = leap.time / leap.seconds;
		// Goes up before it goes across to a high place, and across before it comes down from one.
		const rise = to.y - leap.from.y;
		const across = rise > LEDGE ? t ** 2.4 : rise < -LEDGE ? 1 - (1 - t) ** 2.4 : t;
		at.x = leap.from.x + (to.x - leap.from.x) * across;
		at.z = leap.from.z + (to.z - leap.from.z) * across;
		at.y = leap.from.y + leap.launch * leap.time - (GRAVITY / 2) * leap.time ** 2;
		if (t < 1) return;
		Object.assign(at, to);
		leap = null;
		landing = 1;
		session.play('land');
		next();
		if (waiting === null) return;
		const event = waiting;
		waiting = null;
		request(event);
	}

	function stepHeading(delta: number): boolean {
		const apart = headingGap();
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

	function crouch(): number {
		if (leap !== null && leap.crouch < 1) return Math.sin((leap.crouch * Math.PI) / 2);
		return landing > 0 ? Math.sin(landing * Math.PI) * 0.8 : 0;
	}

	useTask(
		(delta) => {
			time += delta;
			if (!pinned) for (const event of hideAndSeek.step(delta)) onSeek(event);
			if (away) {
				if (glimpseLeft <= 0) return;
				glimpseLeft -= delta;
				if (glimpseLeft <= 0) laser.on = false;
				return;
			}
			if (appear < 1) {
				appear = Math.min(1, appear + delta / APPEAR_SECONDS);
				turn.scale.setScalar(MODEL_SCALE * (0.35 + 0.65 * ease(appear)));
				stale = true;
			}
			const ambient = quality.effectsDensity > 0;
			const purring = purrProgress !== null;
			purrProgress = stepProgress(purrProgress, delta, PURR_SECONDS);
			stepPlan(delta);
			const turning = stepHeading(delta);
			// The paws keep pace with the floor.
			if (speed > 0) walkPhase += delta * WALK_CYCLE_SPEED * Math.min(1.7, speed / 1.15);
			landing = Math.max(0, landing - delta / LAND_SECONDS);
			const tucking = tucked ? 1 : 0;
			const tuckBefore = tuck;
			tuck += Math.min(delta * TUCK_SPEED, Math.max(-delta * TUCK_SPEED, tucking - tuck));
			const blending = stepWeights(weights, mode, delta);
			const blink = stepBlink();
			patLeft = Math.max(0, patLeft - delta);
			flickLeft = Math.max(0, flickLeft - delta);
			const bite = chompAt(chomping);
			const handShown = stepHand(rig.hand, delta, {
				petting: patLeft > 0,
				time,
				reach: bite.reach,
				leave: bite.leave
			});
			const moving =
				mode === 'walk' ||
				blending ||
				turning ||
				landing > 0 ||
				tuck !== tuckBefore ||
				blink < 1 ||
				purring ||
				handShown ||
				flickLeft > 0 ||
				chomping > 0 ||
				sniffing > 0 ||
				ambient !== ambientShown;
			if (!moving && !ambient && !stale) return;
			ambientShown = ambient;
			stale = false;

			mixPoses(pose, weights);
			const sleep = ease(weights[MODES.indexOf('sleep')]);
			const walking = ease(weights[MODES.indexOf('walk')]);
			const airborne = leap !== null && leap.crouch >= 1;
			if (leap !== null && airborne) applyLeap(pose, leap.time / leap.seconds);
			else if (eating > 0) applyEating(pose, time, eating);
			else if (sniffing > 0) applySniff(pose, time, sniffing);
			else applyWalk(pose, walkPhase, speed > 0 ? walking : 0);
			applyCrouch(pose, crouch());
			if (ambient) {
				applyBreath(pose, time, sleep);
				applyTailSway(pose, time, Math.max(sleep, tuck));
			}
			applyTuck(pose, mode, ease(tuck));
			applyFlick(pose, flickLeft);
			if (chomping > 0) applyChomp(pose, bite);
			rig.face.geometry = geometry.faces[bite.mouthOpen ? 'open' : 'shut'];
			applyPose(rig, pose, blink, purrProgress === null ? 0 : purrSquash(purrProgress), eyes);

			const lift = at.y <= 0.02 || leap !== null ? rugHeight(at.x, at.z) : 0;
			root.position.set(at.x, at.y + lift, at.z);
			turn.rotation.y = heading;
			walker.at = at.y < 0.1 && !airborne ? { x: at.x, z: at.z, radius: CAT_RADIUS } : null;
			// Breathing barely moves the shadow, so a resting cat redraws it less often.
			shadowFrame = moving ? 0 : (shadowFrame + 1) % IDLE_SHADOW_FRAMES;
			if (shadowFrame === 0) renderer.shadowMap.needsUpdate = true;
			invalidate();
		},
		{ autoInvalidate: false }
	);

	// --- Feedback ---
	function purr() {
		purrProgress = 0;
		session.play('purr');
		burst('stroke', root.position.x, root.position.y + HEART_Y, root.position.z);
	}

	function pet() {
		if (chomping > 0) return;
		const { petting: next, reaction } = addStroke(petting, time);
		petting = next;
		if (reaction === 'chomp' && canChomp()) {
			startChomp();
			return;
		}
		patLeft = PAT_SECONDS;
		if (reaction === 'purr') purr();
		else flickLeft = FLICK_SECONDS;
	}

	function react(command: Command) {
		if (command.type !== 'stroke' && command.type !== 'give' && command.type !== 'use') return;
		if (command.petId !== cat.id || away) return;
		const effect = effectFor(command, items);
		if (effect === 'stroke') pet();
		else if (effect !== null)
			burst(effect, root.position.x, root.position.y + POP_Y, root.position.z);
	}

	// --- Tap ---
	function tap(event: IntersectionEvent<MouseEvent>) {
		event.stopPropagation();
		if (pinned) {
			purr();
			return;
		}
		const state = session.state?.pets[cat.id];
		const ready = state !== undefined && cooldownRemaining(state, 'stroke', session.gameTime) <= 0;
		// The command comes back through react, which pets her.
		if (ready && session.send({ type: 'stroke', petId: cat.id })?.ok) return;
		pet();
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
		eyes = pin.eyes ?? 'open';
		Object.assign(at, { x: pin.x, y: pin.y ?? 0, z: pin.z });
		heading = pin.heading ?? 0;
		headingGoal = heading;
		weights.fill(0);
		weights[MODES.indexOf(mode)] = 1;
		stale = true;
	});

	onDestroy(() => {
		laser.on = false;
		walker.at = null;
		room.boxShut = false;
		glove.place = null;
		if (!pinned) hideAndSeek.reset();
		hitGeometry.dispose();
		hitMaterial.dispose();
	});
</script>

<T is={root} dispose={false}>
	<!-- Hit box -->
	<T.Mesh
		name={CAT_TARGET}
		geometry={hitGeometry}
		material={hitMaterial}
		position.y={HIT_HEIGHT / 2}
		visible={false}
		dispose={false}
		onclick={tap}
	/>

	<!-- Model -->
	<T is={turn} dispose={false}>
		<T is={rig.model} dispose={false} />
	</T>
</T>

{#if pin === undefined}
	<Peek {geometry} scale={MODEL_SCALE} />
	<Glove {geometry} scale={MODEL_SCALE} />
{/if}
