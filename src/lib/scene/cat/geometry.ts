import {
	BufferAttribute,
	type BufferGeometry,
	CatmullRomCurve3,
	Color,
	Mesh,
	MeshLambertMaterial,
	type Object3D,
	Quaternion,
	Raycaster,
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
const INK = new Color('#5a2f17');
const EYE_X = 0.078;
const EYE_Y = 0.0;
const EYE_WIDTH = 0.03;
const EYE_ARCH = 0.021;
const LINE = 0.0068;
const EYE_RADII: Triple = [0.0235, 0.0265, 0.007];
const FACE_LIFT = 0.002;

export type EyeStyle = 'open' | 'happy' | 'sleep';

export interface CatGeometry {
	body: BufferGeometry;
	head: BufferGeometry;
	face: BufferGeometry;
	ruff: BufferGeometry;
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

// Finds the front of the head, so that the face sits on the facets.
type FacePoint = (x: number, y: number) => { point: Vector3; normal: Vector3 };

function faceOf(head: BufferGeometry): FacePoint {
	const mesh = new Mesh(head);
	const ray = new Raycaster();
	const inward = new Vector3(0, 0, -1);
	return (x, y) => {
		ray.set(new Vector3(x, y, 1), inward);
		const hit = ray.intersectObject(mesh, false)[0];
		if (hit?.normal === undefined || hit.normal === null) throw new Error('The cat has no face');
		return { point: hit.point.addScaledVector(hit.normal, FACE_LIFT), normal: hit.normal };
	};
}

function line(points: Vector3[], width = LINE): BufferGeometry {
	const curve = new CatmullRomCurve3(points);
	const ends = [points[0], points[points.length - 1]].map((end) =>
		paint(new SphereGeometry(width, 10, 8).translate(end.x, end.y, end.z), INK)
	);
	return merge([paint(new TubeGeometry(curve, 24, width, 8), INK), ...ends]);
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
function archedEye(onFace: FacePoint, side: number, arch: number): BufferGeometry {
	const points = [-1, -0.55, 0, 0.55, 1].map(
		(t) => onFace(side * EYE_X + t * EYE_WIDTH, EYE_Y + arch * (1 - t * t)).point
	);
	return line(points);
}

function openEye(onFace: FacePoint, side: number): BufferGeometry {
	const { point, normal } = onFace(side * EYE_X, EYE_Y);
	const facing = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), normal);
	const eye = new SphereGeometry(1, 20, 10).scale(...EYE_RADII).applyQuaternion(facing);
	return paint(eye.translate(point.x, point.y, point.z), INK);
}

// --- Mouth ---
function buildFace(onFace: FacePoint): BufferGeometry {
	const curl = (side: number) =>
		line(
			[
				[0, -0.034],
				[side * 0.004, -0.045],
				[side * 0.016, -0.051],
				[side * 0.028, -0.043]
			].map(([x, y]) => onFace(x, y).point),
			LINE * 0.72
		);
	return merge([curl(-1), curl(1)]);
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
	const ruff = partOf(model, 'ruff');
	const onFace = faceOf(head);
	const face = buildFace(onFace);
	const eyes: Record<EyeStyle, BufferGeometry> = {
		open: bothSides((side) => [openEye(onFace, side)]),
		happy: bothSides((side) => [archedEye(onFace, side, EYE_ARCH)]),
		sleep: bothSides((side) => [archedEye(onFace, side, -EYE_ARCH * 0.7)])
	};
	const material = new MeshLambertMaterial({ vertexColors: true });
	const all = [body, head, ruff, face, leg, ...tail, ...Object.values(eyes)];
	return {
		body,
		head,
		ruff,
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
