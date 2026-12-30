import { Group, Mesh, type Object3D } from 'three';
import { TAIL_SPACING, type CatGeometry, type EyeStyle } from './geometry.ts';
import { buildHand, type Hand } from './hand.ts';
import type { Joint, Pose } from './poses.ts';

export interface CatRig {
	model: Group;
	body: Mesh;
	head: Mesh;
	eyes: Mesh;
	face: Mesh;
	hand: Hand;
	legs: Mesh[];
	tail: Mesh[];
	geometry: CatGeometry;
}

const LEG_COUNT = 4;
const MARKED_LEG = 2;
const EYES_SHUT_BELOW = 0.35;

export function buildCatRig(geometry: CatGeometry): CatRig {
	const { material } = geometry;
	const model = new Group();

	// --- Body ---
	const body = new Mesh(geometry.body, material);

	// --- Head ---
	const head = new Mesh(geometry.head, material);
	const eyes = new Mesh(geometry.eyes.open, material);
	const face = new Mesh(geometry.faces.shut, material);
	const hand = buildHand(geometry.hand, material);
	head.add(eyes, face, hand.mesh);

	// --- Legs ---
	const legs = Array.from(
		{ length: LEG_COUNT },
		(_, index) => new Mesh(index === MARKED_LEG ? geometry.markedLeg : geometry.leg, material)
	);

	// --- Tail ---
	const tail = geometry.tail.map((segment) => new Mesh(segment, material));
	for (let index = 1; index < tail.length; index++) {
		tail[index].position.z = -TAIL_SPACING;
		tail[index - 1].add(tail[index]);
	}

	model.add(body, head, ...legs, tail[0]);
	for (const mesh of [body, head, ...legs, ...tail]) {
		mesh.castShadow = true;
		mesh.receiveShadow = true;
	}
	return { model, body, head, eyes, face, hand, legs, tail, geometry };
}

function place(object: Object3D, joint: Joint): void {
	object.position.fromArray(joint.position);
	object.rotation.fromArray(joint.rotation);
	object.scale.fromArray(joint.scale);
}

export function applyPose(
	rig: CatRig,
	pose: Pose,
	blink: number,
	squash: number,
	awake: EyeStyle = 'open'
): void {
	place(rig.body, pose.body);
	place(rig.head, pose.head);
	for (let index = 0; index < rig.legs.length; index++) place(rig.legs[index], pose.legs[index]);
	rig.tail[0].position.fromArray(pose.tailBase);
	for (let index = 0; index < rig.tail.length; index++) {
		rig.tail[index].rotation.fromArray(pose.tail[index]);
	}
	const { eyes } = rig.geometry;
	const asleep = pose.eyes < EYES_SHUT_BELOW;
	const blinking = awake === 'open' && blink < EYES_SHUT_BELOW;
	rig.eyes.geometry = asleep ? eyes.sleep : blinking ? eyes.happy : eyes[awake];
	rig.model.scale.set(1 + squash * 0.6, 1 - squash, 1 + squash * 0.6);
}
