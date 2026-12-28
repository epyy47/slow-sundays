import {
	BufferAttribute,
	BufferGeometry,
	CapsuleGeometry,
	Color,
	ConeGeometry,
	Euler,
	IcosahedronGeometry,
	Matrix4,
	MeshLambertMaterial,
	Quaternion,
	TorusGeometry,
	Vector3
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { tokens } from '#lib/assets/tokens.ts';

type Triple = [number, number, number];

// --- Colours ---
const FUR = new Color(tokens.catFur);
const CREAM = new Color(tokens.catCream);
const STRIPE = new Color('#cf6d1c');
const NOSE = new Color('#f27f86');
const INNER_EAR = new Color('#f9a9a0');
const EYE = new Color('#4a230e');

// --- Proportions ---
export const BODY_RADII: Triple = [0.165, 0.15, 0.215];
export const HEAD_RADII: Triple = [0.19, 0.162, 0.165];
export const EYE_Y = 0.012;
export const TAIL_SPACING = 0.088;

const EYE_X = 0.086;
const EYE_Z = 0.147;
const EYE_TURN = 0.5;
const TAIL_GIRTHS = [0.068, 0.096, 0.112, 0.1];
const TAIL_REACH = 0.125;
const STRIPE_LIFT = 0.025;
const STRIPE_FIT = 0.93;
const STRIPE_HALF_WIDTH = 0.03;

export interface CatGeometry {
	body: BufferGeometry;
	head: BufferGeometry;
	eyesOpen: BufferGeometry;
	eyesClosed: BufferGeometry;
	leg: BufferGeometry;
	tail: BufferGeometry[];
	material: MeshLambertMaterial;
	triangles: number;
	dispose: () => void;
}

// --- Helpers ---
const matrix = new Matrix4();
const quaternion = new Quaternion();
const euler = new Euler();
const NO_TURN: Triple = [0, 0, 0];

function finish(
	source: BufferGeometry,
	color: Color,
	position: Triple,
	scale: Triple,
	rotation: Triple
): BufferGeometry {
	const geometry = source.getIndex() ? source.toNonIndexed() : source;
	if (geometry !== source) source.dispose();
	const count = geometry.getAttribute('position').count;
	const colors = new Float32Array(count * 3);
	for (let index = 0; index < count; index++) color.toArray(colors, index * 3);
	geometry.setAttribute('color', new BufferAttribute(colors, 3));
	quaternion.setFromEuler(euler.set(...rotation));
	matrix.compose(new Vector3(...position), quaternion, new Vector3(...scale));
	return geometry.applyMatrix4(matrix);
}

function ball(
	color: Color,
	position: Triple,
	radii: Triple,
	rotation: Triple = NO_TURN,
	detail = 1
): BufferGeometry {
	return finish(new IcosahedronGeometry(1, detail), color, position, radii, rotation);
}

function cone(
	color: Color,
	position: Triple,
	size: Triple,
	rotation: Triple = NO_TURN,
	sides = 5
): BufferGeometry {
	return finish(new ConeGeometry(1, 1, sides, 1, true), color, position, size, rotation);
}

function arc(color: Color, position: Triple, radius: number, tube: number, turn: number) {
	const geometry = new TorusGeometry(radius, tube, 4, 5, Math.PI);
	geometry.rotateZ(Math.PI);
	return finish(geometry, color, position, [1, 1, 1], [0, turn, 0]);
}

function merge(parts: BufferGeometry[]): BufferGeometry {
	const merged = mergeGeometries(parts);
	for (const part of parts) part.dispose();
	return merged;
}

function triangleCount(geometry: BufferGeometry): number {
	return geometry.getAttribute('position').count / 3;
}

// --- Body ---
function bodyStripe(z: number): BufferGeometry {
	const fit = STRIPE_FIT * Math.sqrt(1 - (z / BODY_RADII[2]) ** 2);
	return ball(
		STRIPE,
		[0, STRIPE_LIFT, z],
		[BODY_RADII[0] * fit, BODY_RADII[1] * fit, STRIPE_HALF_WIDTH]
	);
}

function buildBody(): BufferGeometry {
	return merge([
		ball(FUR, [0, 0, 0], BODY_RADII),
		ball(FUR, [-0.095, -0.03, -0.1], [0.098, 0.108, 0.118]),
		ball(FUR, [0.095, -0.03, -0.1], [0.098, 0.108, 0.118]),
		ball(CREAM, [0, 0.005, 0.135], [0.165, 0.13, 0.11], [0.3, 0, 0]),
		cone(CREAM, [-0.115, -0.045, 0.125], [0.075, 0.15, 0.07], [0.25, 0, Math.PI + 0.45]),
		cone(CREAM, [0.115, -0.045, 0.125], [0.075, 0.15, 0.07], [0.25, 0, Math.PI - 0.45]),
		cone(CREAM, [-0.045, -0.075, 0.18], [0.075, 0.1, 0.065], [0.5, 0, Math.PI + 0.15]),
		cone(CREAM, [0.045, -0.075, 0.18], [0.075, 0.1, 0.065], [0.5, 0, Math.PI - 0.15]),
		ball(CREAM, [0, -0.085, 0.01], [0.105, 0.07, 0.15]),
		bodyStripe(0.03),
		bodyStripe(-0.065),
		bodyStripe(-0.15)
	]);
}

// --- Head ---
function headStripe(x: number): BufferGeometry {
	const fit = (STRIPE_FIT - 0.005) * Math.sqrt(1 - (x / HEAD_RADII[0]) ** 2);
	return ball(
		STRIPE,
		[x, STRIPE_LIFT, -0.006],
		[STRIPE_HALF_WIDTH * 0.8, HEAD_RADII[1] * fit, HEAD_RADII[2] * fit]
	);
}

function buildEar(side: number): BufferGeometry[] {
	const lean = -side * 0.4;
	const x = side * 0.115;
	return [
		cone(FUR, [x, 0.155, -0.015], [0.078, 0.14, 0.055], [-0.12, side * 0.3, lean], 5),
		cone(INNER_EAR, [x - side * 0.003, 0.147, 0.006], [0.05, 0.098, 0.04], [-0.12, 0, lean], 4)
	];
}

function buildCheek(side: number): BufferGeometry[] {
	const out = -side * (Math.PI / 2);
	return [
		cone(CREAM, [side * 0.165, -0.06, 0.045], [0.06, 0.08, 0.055], [0, 0, out - side * 0.35]),
		cone(CREAM, [side * 0.14, -0.115, 0.05], [0.055, 0.075, 0.05], [0, 0, out - side * 0.9]),
		ball(CREAM, [side * 0.032, -0.066, 0.148], [0.042, 0.034, 0.036])
	];
}

function buildHead(): BufferGeometry {
	return merge([
		ball(FUR, [0, 0, 0], HEAD_RADII, [0.55, 0, 0]),
		...buildEar(-1),
		...buildEar(1),
		ball(CREAM, [0, -0.078, 0.068], [0.152, 0.078, 0.104]),
		ball(CREAM, [0, -0.01, 0.126], [0.048, 0.095, 0.05]),
		ball(CREAM, [0, -0.11, 0.1], [0.05, 0.04, 0.05]),
		...buildCheek(-1),
		...buildCheek(1),
		ball(NOSE, [0, -0.04, 0.18], [0.021, 0.015, 0.013], NO_TURN, 0),
		arc(EYE, [-0.017, -0.06, 0.181], 0.017, 0.006, -0.3),
		arc(EYE, [0.017, -0.06, 0.181], 0.017, 0.006, 0.3),
		headStripe(0),
		headStripe(-0.058),
		headStripe(0.058)
	]);
}

// --- Eyes ---
function buildEyesOpen(): BufferGeometry {
	return merge(
		[-1, 1].map((side) =>
			ball(EYE, [side * EYE_X, 0, EYE_Z], [0.019, 0.023, 0.014], [0, side * EYE_TURN, 0])
		)
	);
}

function buildEyesClosed(): BufferGeometry {
	return merge(
		[-1, 1].map((side) =>
			arc(EYE, [side * EYE_X, 0.008, EYE_Z + 0.004], 0.02, 0.0055, side * EYE_TURN)
		)
	);
}

// --- Leg ---
function buildLeg(): BufferGeometry {
	return merge([
		finish(new CapsuleGeometry(0.054, 0.06, 2, 6), FUR, [0, -0.05, 0], [1, 1, 1], NO_TURN),
		ball(CREAM, [0, -0.094, 0.014], [0.064, 0.044, 0.074])
	]);
}

// --- Tail ---
function buildTail(): BufferGeometry[] {
	return TAIL_GIRTHS.map((girth, index) => {
		const tip = index === TAIL_GIRTHS.length - 1;
		return ball(
			tip ? CREAM : FUR,
			[0, 0, -TAIL_SPACING * 0.55],
			[girth, girth, TAIL_REACH * (tip ? 1.1 : 1)],
			[0, 0, index * 0.6]
		);
	});
}

export function buildCatGeometry(): CatGeometry {
	const body = buildBody();
	const head = buildHead();
	const eyesOpen = buildEyesOpen();
	const eyesClosed = buildEyesClosed();
	const leg = buildLeg();
	const tail = buildTail();
	const material = new MeshLambertMaterial({ vertexColors: true, flatShading: true });
	const all = [body, head, eyesOpen, eyesClosed, leg, ...tail];
	const triangles =
		triangleCount(body) +
		triangleCount(head) +
		triangleCount(eyesOpen) +
		triangleCount(leg) * 4 +
		tail.reduce((sum, segment) => sum + triangleCount(segment), 0);
	return {
		body,
		head,
		eyesOpen,
		eyesClosed,
		leg,
		tail,
		material,
		triangles,
		dispose() {
			for (const geometry of all) geometry.dispose();
			material.dispose();
		}
	};
}
