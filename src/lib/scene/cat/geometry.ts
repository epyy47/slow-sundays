import {
	BufferAttribute,
	type BufferGeometry,
	CatmullRomCurve3,
	Color,
	type Mesh,
	MeshLambertMaterial,
	type Object3D,
	SphereGeometry,
	TubeGeometry,
	Vector3
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type Triple = [number, number, number];

export const CAT_MODEL_PATH = '/assets/cat.glb';
export const TAIL_SPACING = 0.1;
export const TAIL_COUNT = 4;

// --- Face ---
const INK = new Color('#4a2412');
const NOSE = new Color('#c9413c');
const GLINT = new Color('#ffffff');
const EYE_X = 0.092;
const EYE_Y = 0.018;
const EYE_WIDTH = 0.034;
const EYE_ARCH = 0.021;
const LINE = 0.0078;
const FACE_RADII: Triple = [0.214, 0.155, 0.163];
const FACE_LIFT = 0.004;

export type EyeStyle = 'open' | 'happy' | 'sleep';

export interface CatGeometry {
	body: BufferGeometry;
	head: BufferGeometry;
	face: BufferGeometry;
	eyes: Record<EyeStyle, BufferGeometry>;
	leg: BufferGeometry;
	tail: BufferGeometry[];
	material: MeshLambertMaterial;
	dispose: () => void;
}

// --- Helpers ---
function paint(geometry: BufferGeometry, color: Color): BufferGeometry {
	const count = geometry.getAttribute('position').count;
	const colors = new Float32Array(count * 3);
	for (let index = 0; index < count; index++) color.toArray(colors, index * 3);
	geometry.setAttribute('color', new BufferAttribute(colors, 3));
	return geometry;
}

function onFace(x: number, y: number): Vector3 {
	const depth = Math.sqrt(Math.max(0, 1 - (x / FACE_RADII[0]) ** 2 - (y / FACE_RADII[1]) ** 2));
	return new Vector3(x, y, depth * FACE_RADII[2] + FACE_LIFT);
}

function line(points: Vector3[], width = LINE): BufferGeometry {
	const curve = new CatmullRomCurve3(points);
	const ends = [points[0], points[points.length - 1]].map((end) =>
		paint(new SphereGeometry(width, 10, 8).translate(end.x, end.y, end.z), INK)
	);
	return merge([paint(new TubeGeometry(curve, 24, width, 8), INK), ...ends]);
}

function ball(color: Color, at: Vector3, radii: Triple): BufferGeometry {
	const geometry = new SphereGeometry(1, 24, 16).scale(...radii).translate(at.x, at.y, at.z);
	return paint(geometry, color);
}

function merge(parts: BufferGeometry[]): BufferGeometry {
	const merged = mergeGeometries(parts);
	for (const part of parts) part.dispose();
	return merged;
}

function bothSides(build: (side: number) => BufferGeometry[]): BufferGeometry {
	return merge([...build(-1), ...build(1)]);
}

// --- Eyes ---
function archedEye(side: number, arch: number): BufferGeometry {
	const points = [-1, -0.55, 0, 0.55, 1].map((t) =>
		onFace(side * EYE_X + t * EYE_WIDTH, EYE_Y + arch * (1 - t * t))
	);
	return line(points);
}

function openEye(side: number): BufferGeometry[] {
	const at = onFace(side * EYE_X, EYE_Y + 0.008);
	const glint = at.clone().add(new Vector3(0.008, 0.012, 0.0095));
	return [ball(INK, at, [0.0235, 0.029, 0.0105]), ball(GLINT, glint, [0.0072, 0.0082, 0.004])];
}

// --- Nose and mouth ---
function buildFace(): BufferGeometry {
	const mouth = (side: number) =>
		line(
			[
				new Vector3(0, -0.044, 0.1885),
				new Vector3(side * 0.004, -0.055, 0.1885),
				new Vector3(side * 0.018, -0.063, 0.1875),
				new Vector3(side * 0.034, -0.053, 0.186)
			],
			LINE * 0.55
		);
	return merge([
		ball(NOSE, new Vector3(0, -0.031, 0.183), [0.0185, 0.013, 0.011]),
		mouth(-1),
		mouth(1)
	]);
}

// --- Model ---
function partOf(model: Object3D, name: string): BufferGeometry {
	const mesh = model.getObjectByName(name) as Mesh | undefined;
	if (mesh === undefined) throw new Error(`Cat model has no part named ${name}`);
	mesh.updateWorldMatrix(true, false);
	return mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
}

export function buildCatGeometry(model: Object3D): CatGeometry {
	const body = partOf(model, 'body');
	const head = partOf(model, 'head');
	const leg = partOf(model, 'leg');
	const tail = Array.from({ length: TAIL_COUNT }, (_, index) => partOf(model, `tail-${index}`));
	const face = buildFace();
	const eyes: Record<EyeStyle, BufferGeometry> = {
		open: bothSides(openEye),
		happy: bothSides((side) => [archedEye(side, EYE_ARCH)]),
		sleep: bothSides((side) => [archedEye(side, -EYE_ARCH * 0.7)])
	};
	const material = new MeshLambertMaterial({ vertexColors: true });
	const all = [body, head, face, leg, ...tail, ...Object.values(eyes)];
	return {
		body,
		head,
		face,
		eyes,
		leg,
		tail,
		material,
		dispose() {
			for (const geometry of all) geometry.dispose();
			material.dispose();
		}
	};
}
