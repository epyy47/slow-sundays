import { Group, Mesh, type BufferGeometry, type Object3D } from 'three';
import { EYE_Y, TAIL_SPACING, type CatGeometry } from './geometry.ts';
import type { Joint, Pose } from './poses.ts';

export interface CatRig {
	model: Group;
	body: Mesh;
	head: Mesh;
	eyes: Mesh;
	legs: Mesh[];
	tail: Mesh[];
	eyesOpen: BufferGeometry;
	eyesClosed: BufferGeometry;
	drawCalls: number;
}

const LEG_COUNT = 4;
const EYES_SHUT_BELOW = 0.35;

export function buildCatRig(geometry: CatGeometry): CatRig {
	const { material } = geometry;
	const model = new Group();

	// --- Body ---
	const body = new Mesh(geometry.body, material);

	// --- Head ---
	const head = new Mesh(geometry.head, material);
	const eyes = new Mesh(geometry.eyesOpen, material);
	eyes.position.y = EYE_Y;
	head.add(eyes);

	// --- Legs ---
	const legs = Array.from({ length: LEG_COUNT }, () => new Mesh(geometry.leg, material));

	// --- Tail ---
	const tail = geometry.tail.map((segment) => new Mesh(segment, material));
	for (let index = 1; index < tail.length; index++) {
		tail[index].position.z = -TAIL_SPACING;
		tail[index - 1].add(tail[index]);
	}

	model.add(body, head, ...legs, tail[0]);
	const meshes = [body, head, eyes, ...legs, ...tail];
	for (const mesh of meshes) mesh.receiveShadow = true;
	return {
		model,
		body,
		head,
		eyes,
		legs,
		tail,
		eyesOpen: geometry.eyesOpen,
		eyesClosed: geometry.eyesClosed,
		drawCalls: meshes.length
	};
}

function place(object: Object3D, joint: Joint): void {
	object.position.fromArray(joint.position);
	object.rotation.fromArray(joint.rotation);
	object.scale.fromArray(joint.scale);
}

export function applyPose(rig: CatRig, pose: Pose, blink: number, squash: number): void {
	place(rig.body, pose.body);
	place(rig.head, pose.head);
	for (let index = 0; index < rig.legs.length; index++) place(rig.legs[index], pose.legs[index]);
	rig.tail[0].position.fromArray(pose.tailBase);
	for (let index = 0; index < rig.tail.length; index++) {
		rig.tail[index].rotation.fromArray(pose.tail[index]);
	}
	const open = pose.eyes * blink;
	const shut = open < EYES_SHUT_BELOW;
	rig.eyes.geometry = shut ? rig.eyesClosed : rig.eyesOpen;
	rig.eyes.scale.y = shut ? 1 : open;
	rig.model.scale.set(1 + squash * 0.6, 1 - squash, 1 + squash * 0.6);
}
