export type Mode = 'walk' | 'sit' | 'sleep' | 'sploot';
// One share per mode, in the order of MODES.
export type Weights = number[];
export type Triple = [number, number, number];

export interface Joint {
	position: Triple;
	rotation: Triple;
	scale: Triple;
}

export interface Pose {
	body: Joint;
	head: Joint;
	legs: Joint[];
	tailBase: Triple;
	tail: Triple[];
	eyes: number;
	shadow: Triple;
}

export const MODES: Mode[] = ['walk', 'sit', 'sleep', 'sploot'];

// --- Timing ---
export const BLEND_SECONDS = 0.3;
export const WALK_CYCLE_SPEED = 11;
export const BLINK_SECONDS = 0.16;
export const BLINK_MIN_SECONDS = 2.5;
export const BLINK_MAX_SECONDS = 5;
export const PURR_SECONDS = 0.7;

// --- Motion ---
const LEG_SWING = 0.5;
const LEG_LIFT = 0.018;
const LEG_PHASES = [0, Math.PI, Math.PI, 0];
const BODY_BOB = 0.009;
const BODY_WADDLE = 0.045;
const HEAD_BOB = 0.007;
const HEAD_NOD = 0.05;
const TAIL_WAG = 0.16;
const BREATH_SPEED = 2.4;
const BREATH_SIZE = 0.016;
const SLEEP_BREATH_SPEED = 1.3;
const SLEEP_BREATH_SIZE = 0.04;
const TAIL_SWAY_SPEED = 1.7;
const TAIL_SWAY = 0.11;
const TAIL_SWAY_LAG = 0.55;
const SLEEP_TAIL_SWAY = 0.2;
const PURR_SQUASH = 0.1;
const PURR_WOBBLES = 3;

const ONE: Triple = [1, 1, 1];
const FLAT = -1.5;

function joint(position: Triple, rotation: Triple = [0, 0, 0], scale: Triple = ONE): Joint {
	return { position, rotation, scale };
}

function pair(position: Triple, rotation: Triple = [0, 0, 0], size = 1): Joint[] {
	const [x, y, z] = position;
	const [pitch, yaw, roll] = rotation;
	const scale: Triple = [size, size, size];
	return [joint([-x, y, z], [pitch, -yaw, -roll], scale), joint([x, y, z], rotation, scale)];
}

export const POSES: Record<Mode, Pose> = {
	walk: {
		body: joint([0, 0.215, -0.03], [-0.06, 0, 0]),
		head: joint([0, 0.4, 0.17], [-0.3, 0, 0]),
		legs: [...pair([0.085, 0.135, 0.1]), ...pair([0.095, 0.135, -0.15])],
		tailBase: [0, 0.27, -0.19],
		tail: [
			[1.0, 0, 0],
			[0.3, 0, 0],
			[0.3, 0, 0],
			[0.45, 0, 0]
		],
		eyes: 1,
		shadow: [0.3, 1, 0.38]
	},
	sit: {
		body: joint([0, 0.2, -0.05], [-1.02, 0, 0], [1.04, 1, 0.98]),
		head: joint([0, 0.48, 0.07], [-0.34, 0, 0]),
		legs: [
			...pair([0.07, 0.14, 0.105], [0.08, 0, 0]),
			...pair([0.145, 0.052, -0.02], [FLAT, 0.32, 0], 0.85)
		],
		tailBase: [0.09, 0.1, -0.17],
		tail: [
			[0, -1.45, 0],
			[0, -0.75, 0],
			[0, -0.6, 0],
			[0, -0.4, 0]
		],
		eyes: 1,
		shadow: [0.36, 1, 0.34]
	},
	sleep: {
		body: joint([0, 0.14, -0.03], [0, 0, 0], [1.1, 0.95, 0.82]),
		head: joint([-0.05, 0.17, 0.13], [-0.12, 0.1, 0.14]),
		legs: [
			joint([-0.1, 0.045, 0.24], [FLAT, 0, 0], [0.9, 0.9, 0.9]),
			joint([0.03, 0.045, 0.24], [FLAT, 0, 0], [0.9, 0.9, 0.9]),
			...pair([0.1, 0.05, -0.1], [FLAT, 0, 0], 0.8)
		],
		tailBase: [0.13, 0.11, -0.13],
		tail: [
			[0, -2.1, 0],
			[0, -0.6, 0],
			[0, -0.45, 0],
			[0, -0.55, 0]
		],
		eyes: 0,
		shadow: [0.4, 1, 0.4]
	},
	// Flat on her belly, with all four paws out.
	sploot: {
		body: joint([0, 0.115, -0.02], [0, 0, 0], [1.12, 0.74, 1.12]),
		head: joint([0, 0.23, 0.2], [-0.2, -0.55, 0]),
		legs: [
			...pair([0.1, 0.05, 0.26], [FLAT, 0.15, 0], 0.9),
			...pair([0.13, 0.055, -0.27], [-FLAT, -0.35, 0], 0.95)
		],
		tailBase: [0, 0.12, -0.21],
		tail: [
			[0.1, 0.3, 0],
			[-0.05, 0.25, 0],
			[0, 0.2, 0],
			[0, 0.1, 0]
		],
		eyes: 1,
		shadow: [0.4, 1, 0.45]
	}
};

// --- Blending ---
export function ease(t: number): number {
	const clamped = Math.min(1, Math.max(0, t));
	return clamped * clamped * (3 - 2 * clamped);
}

export function stepWeights(weights: Weights, mode: Mode, delta: number): boolean {
	const step = delta / BLEND_SECONDS;
	let changed = false;
	for (let index = 0; index < MODES.length; index++) {
		const goal = MODES[index] === mode ? 1 : 0;
		const current = weights[index];
		if (current === goal) continue;
		weights[index] =
			current < goal ? Math.min(goal, current + step) : Math.max(goal, current - step);
		changed = true;
	}
	return changed;
}

function mixTriple(out: Triple, pick: (pose: Pose) => Triple, shares: Weights): void {
	for (let axis = 0; axis < 3; axis++) {
		let value = 0;
		for (let index = 0; index < MODES.length; index++) {
			value += pick(POSES[MODES[index]])[axis] * shares[index];
		}
		out[axis] = value;
	}
}

function mixJoint(out: Joint, pick: (pose: Pose) => Joint, shares: Weights): void {
	mixTriple(out.position, (pose) => pick(pose).position, shares);
	mixTriple(out.rotation, (pose) => pick(pose).rotation, shares);
	mixTriple(out.scale, (pose) => pick(pose).scale, shares);
}

export function createPose(): Pose {
	return structuredClone(POSES.sit);
}

export function mixPoses(out: Pose, weights: Weights): void {
	const eased = weights.map(ease);
	const total = eased.reduce((sum, weight) => sum + weight, 0) || 1;
	const shares = eased.map((weight) => weight / total);
	mixJoint(out.body, (pose) => pose.body, shares);
	mixJoint(out.head, (pose) => pose.head, shares);
	for (let index = 0; index < out.legs.length; index++) {
		mixJoint(out.legs[index], (pose) => pose.legs[index], shares);
	}
	mixTriple(out.tailBase, (pose) => pose.tailBase, shares);
	for (let index = 0; index < out.tail.length; index++) {
		mixTriple(out.tail[index], (pose) => pose.tail[index], shares);
	}
	mixTriple(out.shadow, (pose) => pose.shadow, shares);
	out.eyes = 0;
	for (let index = 0; index < MODES.length; index++) {
		out.eyes += POSES[MODES[index]].eyes * shares[index];
	}
}

// --- Walk cycle ---
export function applyWalk(pose: Pose, phase: number, weight: number): void {
	if (weight <= 0) return;
	for (let index = 0; index < pose.legs.length; index++) {
		const leg = pose.legs[index];
		const legPhase = phase + LEG_PHASES[index];
		leg.rotation[0] += Math.sin(legPhase) * LEG_SWING * weight;
		leg.position[1] += Math.max(0, -Math.cos(legPhase)) * LEG_LIFT * weight;
	}
	const bob = Math.sin(phase * 2);
	pose.body.position[1] += bob * BODY_BOB * weight;
	pose.body.rotation[2] += Math.sin(phase) * BODY_WADDLE * weight;
	pose.head.position[1] += Math.sin(phase * 2 - 0.7) * HEAD_BOB * weight;
	pose.head.rotation[0] += Math.sin(phase * 2 - 0.7) * HEAD_NOD * weight;
	pose.head.rotation[2] -= Math.sin(phase) * BODY_WADDLE * 0.6 * weight;
	pose.tailBase[1] += bob * BODY_BOB * weight;
	pose.tail[0][1] += Math.sin(phase) * TAIL_WAG * weight;
	pose.tail[2][1] += Math.sin(phase - 0.8) * TAIL_WAG * weight;
}

// --- Tuck: the tail stays in line with the body, and upright when she sits ---
const TUCKED: Record<Mode, { base: Triple; tail: Triple[] }> = {
	walk: {
		base: [0, 0.25, -0.2],
		tail: [
			[0.1, 0, 0],
			[0.05, 0, 0],
			[0.05, 0, 0],
			[0.1, 0, 0]
		]
	},
	sit: {
		base: [0, 0.14, -0.14],
		tail: [
			[1.2, 0, 0],
			[0.3, 0, 0],
			[0.1, 0, 0],
			[-0.2, 0, 0]
		]
	},
	sploot: {
		base: [0, 0.12, -0.21],
		tail: [
			[0, 0, 0],
			[0, 0, 0],
			[0, 0, 0],
			[0, 0, 0]
		]
	},
	sleep: {
		base: [0, 0.16, -0.17],
		tail: [
			[0.05, 0, 0],
			[0, 0, 0],
			[0, 0, 0],
			[0, 0, 0]
		]
	}
};

export function applyTuck(pose: Pose, mode: Mode, weight: number): void {
	if (weight <= 0) return;
	const { base, tail } = TUCKED[mode];
	for (let axis = 0; axis < 3; axis++) {
		pose.tailBase[axis] += (base[axis] - pose.tailBase[axis]) * weight;
		for (let index = 0; index < tail.length; index++) {
			pose.tail[index][axis] += (tail[index][axis] - pose.tail[index][axis]) * weight;
		}
	}
}

// --- Leap ---
export function applyLeap(pose: Pose, progress: number): void {
	const pitch = Math.cos(progress * Math.PI) * 0.4;
	pose.body.rotation[0] -= pitch;
	pose.head.position[1] += pitch * 0.12;
	for (let index = 0; index < pose.legs.length; index++) {
		pose.legs[index].rotation[0] += index < 2 ? -0.9 : 0.9;
	}
}

// --- Crouch before a jump and after a landing ---
export function applyCrouch(pose: Pose, amount: number): void {
	pose.body.position[1] -= 0.055 * amount;
	pose.body.scale[1] *= 1 - 0.1 * amount;
	pose.head.position[1] -= 0.085 * amount;
	pose.tailBase[1] -= 0.05 * amount;
	for (let index = 0; index < pose.legs.length; index++) {
		pose.legs[index].rotation[0] += (index < 2 ? -0.35 : 0.35) * amount;
		pose.legs[index].position[1] -= 0.02 * amount;
	}
}

// --- Eating ---
export function applyEating(pose: Pose, time: number, weight: number): void {
	const nibble = Math.sin(time * 9) * 0.012;
	pose.head.position[1] -= (0.17 + nibble) * weight;
	pose.head.position[2] += 0.07 * weight;
	pose.head.rotation[0] += 0.95 * weight;
	pose.body.rotation[0] += 0.16 * weight;
}

// --- Sniffing: nose out, with quick little nods ---
export function applySniff(pose: Pose, time: number, weight: number): void {
	const nod = Math.sin(time * 22) * 0.035 + Math.sin(time * 5) * 0.05;
	pose.head.position[1] -= 0.09 * weight;
	pose.head.position[2] += 0.07 * weight;
	pose.head.rotation[0] += (0.42 + nod) * weight;
	pose.head.rotation[1] += Math.sin(time * 3.2) * 0.22 * weight;
	pose.body.rotation[0] += 0.08 * weight;
}

// --- Chomp: she turns to the hand, nibbles it lightly, and lets go ---
export const CHOMP_SECONDS = 2.6;
const CHOMP_REACH = 0.2;
const CHOMP_RELEASE = 0.74;
const NIBBLES = 4;

export interface Chomp {
	// How far the hand has come from her head to her mouth, and how far it has left again.
	reach: number;
	leave: number;
	nibbling: boolean;
	mouthOpen: boolean;
	bite: number;
}

export function chompAt(progress: number): Chomp {
	const nibbling = progress > CHOMP_REACH && progress < CHOMP_RELEASE;
	const beat = ((progress - CHOMP_REACH) / (CHOMP_RELEASE - CHOMP_REACH)) * NIBBLES;
	const bite = nibbling ? Math.sin((beat % 1) * Math.PI) : 0;
	return {
		reach: ease(progress / CHOMP_REACH),
		leave: ease((progress - CHOMP_RELEASE) / (1 - CHOMP_RELEASE)),
		nibbling,
		mouthOpen:
			(progress > CHOMP_REACH * 0.6 && !nibbling && progress < CHOMP_RELEASE) ||
			(nibbling && bite < 0.6),
		bite
	};
}

export function applyChomp(pose: Pose, { reach, leave, bite }: Chomp): void {
	const weight = reach * (1 - leave);
	pose.head.rotation[1] += 0.16 * weight;
	pose.head.rotation[2] -= 0.1 * weight;
	pose.head.rotation[0] += 0.09 * bite * weight;
	pose.head.position[2] += (0.012 + 0.01 * bite) * weight;
}

// --- Tail flick: she has had enough ---
export const FLICK_SECONDS = 1.3;

export function applyFlick(pose: Pose, left: number): void {
	if (left <= 0) return;
	const weight = ease(Math.min(1, left * 3));
	for (let index = 0; index < pose.tail.length; index++) {
		pose.tail[index][1] += Math.sin(left * 16 - index * 0.7) * 0.2 * weight;
	}
	pose.head.rotation[0] -= 0.1 * weight;
	pose.head.rotation[2] += 0.08 * weight;
}

// --- Idle ---
export function applyBreath(pose: Pose, time: number, sleep: number): void {
	const awake = Math.sin(time * BREATH_SPEED) * BREATH_SIZE * (1 - sleep);
	const asleep = Math.sin(time * SLEEP_BREATH_SPEED) * SLEEP_BREATH_SIZE * sleep;
	const breath = awake + asleep;
	pose.body.scale[0] *= 1 + breath;
	pose.body.scale[1] *= 1 + breath;
	pose.body.position[1] += breath * 0.05;
	pose.head.position[1] += breath * 0.12;
}

export function applyTailSway(pose: Pose, time: number, sleep: number): void {
	const amount = TAIL_SWAY * (1 - sleep) + TAIL_SWAY * SLEEP_TAIL_SWAY * sleep;
	for (let index = 0; index < pose.tail.length; index++) {
		const reach = (index + 1) / pose.tail.length;
		pose.tail[index][1] +=
			Math.sin(time * TAIL_SWAY_SPEED - index * TAIL_SWAY_LAG) * amount * reach;
	}
}

// --- Blink ---
export function blinkOpenness(progress: number): number {
	if (progress <= 0 || progress >= 1) return 1;
	return Math.abs(1 - 2 * progress);
}

// --- Purr ---
export function purrSquash(progress: number): number {
	if (progress <= 0 || progress >= 1) return 0;
	return Math.sin(progress * Math.PI * PURR_WOBBLES) * (1 - progress) * PURR_SQUASH;
}
