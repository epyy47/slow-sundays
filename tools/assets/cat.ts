import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

// Sculpts the cat from broad facets with soft edges and writes one mesh per moving part.
// Axes: x is the side, y is up, z is forward. Each part is centred on its own joint.

const OUTPUT = resolve(import.meta.dirname, '../../static/assets/cat.glb');

type Vec3 = [number, number, number];
type Field = (x: number, y: number, z: number) => number;
type Paint = (x: number, y: number, z: number) => Vec3;

interface Part {
	name: string;
	field: Field;
	paint: Paint;
	min: Vec3;
	max: Vec3;
	cell: number;
}

// --- Colours ---
function hex(value: string): Vec3 {
	const channel = (at: number) => (parseInt(value.slice(at, at + 2), 16) / 255) ** 2.2;
	return [channel(1), channel(3), channel(5)];
}

const FUR = hex('#dd9750');
const CREAM = hex('#fdeed0');
const INNER_EAR = hex('#f29a92');
const SHADE: Vec3 = [0.74, 0.58, 0.48];

// --- Shape helpers ---
function clamp(value: number, low = 0, high = 1): number {
	return Math.min(high, Math.max(low, value));
}

function smoothstep(from: number, to: number, value: number): number {
	const t = clamp((value - from) / (to - from));
	return t * t * (3 - 2 * t);
}

function blend(a: number, b: number, softness: number): number {
	const h = clamp(0.5 + (0.5 * (b - a)) / softness);
	return b * (1 - h) + a * h - softness * h * (1 - h);
}

function carve(a: number, b: number, softness: number): number {
	return -blend(-a, b, softness);
}

function ellipsoid(x: number, y: number, z: number, c: Vec3, r: Vec3): number {
	const px = (x - c[0]) / r[0];
	const py = (y - c[1]) / r[1];
	const pz = (z - c[2]) / r[2];
	const near = Math.hypot(px, py, pz);
	const slope = Math.hypot(px / r[0], py / r[1], pz / r[2]) + 1e-9;
	return (near * (near - 1)) / slope;
}

function mix(a: Vec3, b: Vec3, t: number): Vec3 {
	return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

// A crisp painted edge: 1 inside, 0 outside.
const EDGE = 0.003;
function inside(distance: number): number {
	return smoothstep(EDGE, -EDGE, distance);
}

// --- Facets: broad flat planes that touch an ellipsoid, with softened edges ---
const SOFT_EDGE = 0.007;

// Rings of directions from pole to pole along y, turned a little so that no two rings line up.
function directions(rings: [height: number, count: number, turn: number][]): Vec3[] {
	return rings.flatMap(([height, count, turn]) =>
		Array.from({ length: count }, (_, step): Vec3 => {
			const angle = ((step + turn) / count) * Math.PI * 2;
			const flat = Math.sqrt(1 - height * height);
			return [Math.sin(angle) * flat, height, Math.cos(angle) * flat];
		})
	);
}

const BROAD = directions([
	[1, 1, 0],
	[0.66, 6, 0.5],
	[0.08, 8, 0.5],
	[-0.62, 6, 0],
	[-1, 1, 0]
]);
const CHUNKY = directions([
	[0.8, 4, 0.5],
	[0.05, 6, 0.5],
	[-0.75, 4, 0]
]);

function facets(c: Vec3, r: Vec3, normals: Vec3[], softness = SOFT_EDGE): Field {
	const planes = normals.map((n) => {
		const reach = Math.hypot(n[0] * r[0], n[1] * r[1], n[2] * r[2]);
		return [...n, reach] as const;
	});
	return (x, y, z) => {
		const px = x - c[0];
		const py = y - c[1];
		const pz = z - c[2];
		let d = -1;
		for (const [nx, ny, nz, reach] of planes) {
			d = -blend(-d, -(nx * px + ny * py + nz * pz - reach), softness);
		}
		return d;
	};
}

// --- Head ---
const EAR_LEAN = 0.26;
const EAR_HEIGHT = 0.16;
const EAR_WIDTH = 0.08;

function earSpace(x: number, y: number, z: number): Vec3 {
	const side = Math.abs(x) - 0.122;
	const up = y - 0.085;
	const cos = Math.cos(EAR_LEAN);
	const sin = Math.sin(EAR_LEAN);
	return [side * cos - up * sin, side * sin + up * cos, z + 0.015];
}

function earShape(ex: number, ey: number, ez: number, size: number): number {
	const slope = Math.hypot(1, EAR_WIDTH / EAR_HEIGHT);
	const rest = EAR_WIDTH * (1 - ey / EAR_HEIGHT) - (1 - size) * EAR_WIDTH;
	const sides = (Math.abs(ex) - rest) / slope;
	const front = (ez - 0.045 * (1 - ey / EAR_HEIGHT) - 0.004) / 1.04;
	const point = ey - EAR_HEIGHT * 0.9;
	return -blend(blend(-sides, -front, 0.012), -point, 0.02);
}

const skull = facets([0, 0.005, 0], [0.212, 0.128, 0.155], BROAD, 0.009);
const cheek = facets([0.145, -0.03, 0.02], [0.08, 0.06, 0.1], CHUNKY, 0.012);
const cheekTip = facets([0.228, -0.036, 0.012], [0.034, 0.02, 0.05], CHUNKY);

const head: Field = (x, y, z) => {
	const ax = Math.abs(x);
	let d = blend(skull(ax, y, z), cheek(ax, y, z), 0.03);
	d = blend(d, cheekTip(ax, y, z), 0.02);
	d = blend(d, ellipsoid(x, y, z, [0, -0.04, 0.135], [0.06, 0.04, 0.045]), 0.03);
	const [ex, ey, ez] = earSpace(x, y, z);
	let ear = Math.max(earShape(ex, ey, ez, 1), -ez - 0.03, -ey - 0.03);
	const dish = Math.max(
		earShape(ex, ey - 0.01, 0, 0.76),
		0.03 - ey,
		0.012 * (1 - ey / EAR_HEIGHT) - ez
	);
	ear = carve(ear, dish, 0.006);
	return blend(d, ear, 0.012);
};

const paintHead: Paint = (x, y, z) => {
	const ax = Math.abs(x);
	let c = FUR;
	// A blaze from the forehead that opens into a cream muzzle and lower cheeks.
	const blaze = Math.max((ax - 0.062 * clamp((0.112 - y) / 0.13)) * 0.9, y - 0.112);
	const mask = y + 0.03 + 0.12 * Math.max(0, ax - 0.06) - 0.1 * Math.max(0, ax - 0.16);
	const white = blend(blaze, mask, 0.012);
	if (z > 0) c = mix(c, CREAM, inside(white));
	else c = mix(c, CREAM, inside(y + 0.055));
	const [ex, ey, ez] = earSpace(x, y, z);
	const dish = Math.max(earShape(ex, ey - 0.01, 0, 0.78), 0.027 - ey);
	if (ez > -0.004 && ez < 0.02) c = mix(c, INNER_EAR, inside(dish));
	return c;
};

// --- Ruff: one cream collar under the chin with a few broad points ---
const collar = facets([0, -0.095, 0.012], [0.21, 0.105, 0.152], BROAD, 0.01);
const FRINGE = 0.026;
const POINT = 0.035;
const LOBES = 2.5;

const ruff: Field = (x, y, z) => {
	const around = Math.atan2(Math.abs(x), z - 0.01);
	const across = Math.abs((((around / Math.PI) * LOBES + 0.5) % 1) - 0.5) * 2;
	const lobe = Math.sqrt(1 - Math.min(0.98, across) ** 2) - 0.6;
	const middle = POINT * clamp(1 - around / 1.4);
	const low = smoothstep(-0.1, -0.19, y);
	return (
		collar(Math.abs(x), y + lobe * FRINGE * low + middle * smoothstep(-0.06, -0.2, y), z) * 0.8
	);
};

// --- Body ---
const trunk = facets([0, 0, -0.01], [0.168, 0.152, 0.215], BROAD, 0.008);
const hip = facets([0.06, -0.022, -0.1], [0.118, 0.122, 0.125], BROAD, 0.008);

const body: Field = (x, y, z) => {
	const ax = Math.abs(x);
	return blend(trunk(ax, y, z), hip(ax, y, z), 0.03);
};

const paintBody: Paint = (x, y, z) => {
	const haunch = y + 0.085 - 0.25 * Math.max(0, -z - 0.12);
	return mix(FUR, CREAM, inside(haunch));
};

// --- Leg ---
const shin = facets(
	[0, -0.045, 0.004],
	[0.062, 0.12, 0.064],
	directions([
		[0.9, 1, 0],
		[0, 7, 0.5]
	]),
	0.012
);
const paw = facets([0, -0.1, 0.02], [0.066, 0.045, 0.074], BROAD, 0.01);

const leg: Field = (x, y, z) => Math.max(blend(shin(x, y, z), paw(x, y, z), 0.02), -y - 0.135);

const paintLeg: Paint = (_x, y) => mix(FUR, CREAM, inside(y - 0.05));

// --- Tail: four joints that overlap into one plume ---
const TAIL_SPACING = 0.1;
const TAIL_GIRTHS = [0.052, 0.085, 0.13, 0.142];
const TAIL_SIDES = 7;

function tailField(index: number): Field {
	const from = TAIL_GIRTHS[index];
	const tip = index === TAIL_GIRTHS.length - 1;
	const to = tip ? 0.075 : TAIL_GIRTHS[index + 1];
	const length = tip ? 0.13 : TAIL_SPACING;
	const slope = (to - from) / length;
	const steep = Math.hypot(1, slope);
	return (x, y, z) => {
		const along = -z;
		let d = tip ? along - length : along - length - to * 0.45;
		d = -blend(-d, -(z - from * 0.45), 0.012);
		for (let side = 0; side < TAIL_SIDES; side++) {
			const turn = ((side + 0.5) / TAIL_SIDES) * Math.PI * 2;
			const out = x * Math.sin(turn) + y * Math.cos(turn);
			d = -blend(-d, -(out - from - slope * along) / steep, 0.012);
			// Slanted shoulders round off both ends, inside the neighbouring joints.
			const end = (out + along - length - to * 1.05) / Math.SQRT2;
			const start = (out - along - from * 1.05) / Math.SQRT2;
			d = -blend(-d, -Math.max(end, start), 0.012);
		}
		return d;
	};
}

function paintTail(index: number): Paint {
	const last = TAIL_GIRTHS.length - 1;
	if (index < last) return () => FUR;
	return (x, y, z) => {
		const turn = (Math.atan2(x, y) / Math.PI) * 2;
		const zigzag = Math.abs((((turn % 1) + 1) % 1) - 0.5) * 0.07;
		return mix(FUR, CREAM, inside(0.02 + zigzag + z));
	};
}

// --- Surface nets ---
function sculpt(part: Part) {
	const { field, min, max, cell } = part;
	const size = [0, 1, 2].map((axis) => Math.ceil((max[axis] - min[axis]) / cell) + 1);
	const [nx, ny, nz] = size;
	const values = new Float32Array(nx * ny * nz);
	const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
	for (let k = 0; k < nz; k++)
		for (let j = 0; j < ny; j++)
			for (let i = 0; i < nx; i++)
				values[at(i, j, k)] = field(min[0] + i * cell, min[1] + j * cell, min[2] + k * cell);

	const ids = new Int32Array(nx * ny * nz).fill(-1);
	const positions: number[] = [];
	for (let k = 0; k < nz - 1; k++)
		for (let j = 0; j < ny - 1; j++)
			for (let i = 0; i < nx - 1; i++) {
				let crossings = 0;
				const sum: Vec3 = [0, 0, 0];
				for (let edge = 0; edge < 12; edge++) {
					const axis = edge >> 2;
					const from: Vec3 = [0, 0, 0];
					from[(axis + 1) % 3] = edge & 1;
					from[(axis + 2) % 3] = (edge >> 1) & 1;
					const to: Vec3 = [...from];
					to[axis] = 1;
					const a = values[at(i + from[0], j + from[1], k + from[2])];
					const b = values[at(i + to[0], j + to[1], k + to[2])];
					if (a < 0 === b < 0) continue;
					const t = a / (a - b);
					for (let n = 0; n < 3; n++) sum[n] += from[n] + (to[n] - from[n]) * t;
					crossings++;
				}
				if (crossings === 0) continue;
				ids[at(i, j, k)] = positions.length / 3;
				positions.push(
					min[0] + (i + sum[0] / crossings) * cell,
					min[1] + (j + sum[1] / crossings) * cell,
					min[2] + (k + sum[2] / crossings) * cell
				);
			}

	const indices: number[] = [];
	const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
		if (Math.min(a, b, c, d) < 0) throw new Error(`${part.name}: shape leaves its box`);
		if (flip) indices.push(a, c, b, a, d, c);
		else indices.push(a, b, c, a, c, d);
	};
	for (let k = 1; k < nz - 1; k++)
		for (let j = 1; j < ny - 1; j++)
			for (let i = 1; i < nx - 1; i++) {
				const here = values[at(i, j, k)] < 0;
				if (here !== values[at(i + 1, j, k)] < 0)
					quad(
						ids[at(i, j - 1, k - 1)],
						ids[at(i, j, k - 1)],
						ids[at(i, j, k)],
						ids[at(i, j - 1, k)],
						!here
					);
				if (here !== values[at(i, j + 1, k)] < 0)
					quad(
						ids[at(i - 1, j, k - 1)],
						ids[at(i - 1, j, k)],
						ids[at(i, j, k)],
						ids[at(i, j, k - 1)],
						!here
					);
				if (here !== values[at(i, j, k + 1)] < 0)
					quad(
						ids[at(i - 1, j - 1, k)],
						ids[at(i, j - 1, k)],
						ids[at(i, j, k)],
						ids[at(i - 1, j, k)],
						!here
					);
			}
	return { positions, indices };
}

// --- Normals, paint and soft creases ---
const CREASE_STEPS = [0.012, 0.028, 0.05];

function finish(part: Part, positions: number[]) {
	const { field, paint } = part;
	const normals: number[] = [];
	const colors: number[] = [];
	const e = 0.002;
	for (let at = 0; at < positions.length; at += 3) {
		const x = positions[at];
		const y = positions[at + 1];
		const z = positions[at + 2];
		const nx = field(x + e, y, z) - field(x - e, y, z);
		const ny = field(x, y + e, z) - field(x, y - e, z);
		const nz = field(x, y, z + e) - field(x, y, z - e);
		const length = Math.hypot(nx, ny, nz) || 1;
		const n: Vec3 = [nx / length, ny / length, nz / length];
		normals.push(...n);
		let open = 0;
		for (const step of CREASE_STEPS) {
			open += clamp(field(x + n[0] * step, y + n[1] * step, z + n[2] * step) / step);
		}
		const light = smoothstep(0.25, 0.95, open / CREASE_STEPS.length);
		const c = paint(x, y, z);
		for (let i = 0; i < 3; i++) colors.push(clamp(c[i] * (SHADE[i] + (1 - SHADE[i]) * light)));
	}
	return { normals, colors };
}

// --- Fewer triangles: flat facets need only a few, painted edges keep theirs ---
const MAX_ERROR = 0.003;
const COLOUR_WEIGHT = 1.6;
const NORMAL_WEIGHT = 0.25;

function reduce(
	indices: number[],
	positions: number[],
	{ normals, colors }: { normals: number[]; colors: number[] }
) {
	const count = positions.length / 3;
	const attributes = new Float32Array(count * 6);
	for (let vertex = 0; vertex < count; vertex++) {
		for (let axis = 0; axis < 3; axis++) {
			attributes[vertex * 6 + axis] = normals[vertex * 3 + axis];
			attributes[vertex * 6 + 3 + axis] = colors[vertex * 3 + axis];
		}
	}
	const weights = [NORMAL_WEIGHT, COLOUR_WEIGHT].flatMap((weight) => [weight, weight, weight]);
	const [kept] = MeshoptSimplifier.simplifyWithAttributes(
		new Uint32Array(indices),
		new Float32Array(positions),
		3,
		attributes,
		6,
		weights,
		null,
		0,
		MAX_ERROR
	);
	const ids = new Map<number, number>();
	const packed = { positions: [], normals: [], colors: [], indices: [] } as Record<
		'positions' | 'normals' | 'colors' | 'indices',
		number[]
	>;
	for (const old of kept) {
		let id = ids.get(old);
		if (id === undefined) {
			id = ids.size;
			ids.set(old, id);
			packed.positions.push(...positions.slice(old * 3, old * 3 + 3));
			packed.normals.push(...normals.slice(old * 3, old * 3 + 3));
			packed.colors.push(...colors.slice(old * 3, old * 3 + 3));
		}
		packed.indices.push(id);
	}
	return packed;
}

// --- Parts ---
const parts: Part[] = [
	{
		name: 'head',
		field: head,
		paint: paintHead,
		min: [-0.27, -0.24, -0.2],
		max: [0.27, 0.3, 0.22],
		cell: 0.0068
	},
	{
		name: 'ruff',
		field: ruff,
		paint: () => CREAM,
		min: [-0.25, -0.3, -0.16],
		max: [0.25, 0.06, 0.24],
		cell: 0.0075
	},
	{
		name: 'body',
		field: body,
		paint: paintBody,
		min: [-0.23, -0.21, -0.26],
		max: [0.23, 0.2, 0.32],
		cell: 0.007
	},
	{
		name: 'leg',
		field: leg,
		paint: paintLeg,
		min: [-0.1, -0.16, -0.1],
		max: [0.1, 0.13, 0.13],
		cell: 0.007
	},
	...TAIL_GIRTHS.map((_, index) => ({
		name: `tail-${index}`,
		field: tailField(index),
		paint: paintTail(index),
		min: [-0.21, -0.21, -0.22] as Vec3,
		max: [0.21, 0.21, 0.15] as Vec3,
		cell: 0.0085
	}))
];

await MeshoptSimplifier.ready;
const document = new Document();
const buffer = document.createBuffer();
const material = document.createMaterial('cat').setMetallicFactor(0).setRoughnessFactor(1);
const scene = document.createScene();
for (const part of parts) {
	const sculpted = sculpt(part);
	const { positions, normals, colors, indices } = reduce(
		sculpted.indices,
		sculpted.positions,
		finish(part, sculpted.positions)
	);
	const vec3 = (values: number[]) =>
		document.createAccessor().setType('VEC3').setArray(new Float32Array(values)).setBuffer(buffer);
	const primitive = document
		.createPrimitive()
		.setAttribute('POSITION', vec3(positions))
		.setAttribute('NORMAL', vec3(normals))
		.setAttribute('COLOR_0', vec3(colors))
		.setIndices(
			document
				.createAccessor()
				.setType('SCALAR')
				.setArray(new Uint32Array(indices))
				.setBuffer(buffer)
		)
		.setMaterial(material);
	const mesh = document.createMesh(part.name).addPrimitive(primitive);
	scene.addChild(document.createNode(part.name).setMesh(mesh));
	console.log(part.name, indices.length / 3, 'triangles');
}

await MeshoptEncoder.ready;
await document.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
const io = new NodeIO()
	.registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
	.registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const bytes = await io.writeBinary(document);
await mkdir(dirname(OUTPUT), { recursive: true });
await writeFile(OUTPUT, bytes);
console.log('cat.glb', bytes.length, 'bytes');
