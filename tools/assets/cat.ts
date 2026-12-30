import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';

// Sculpts the cat from smooth blended shapes and writes one mesh per moving part.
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

const FUR = hex('#e39c4c');
const STRIPE = hex('#bf7634');
const CREAM = hex('#fff3dc');
const INNER_EAR = hex('#f7ab9c');
const SHADE: Vec3 = [0.7, 0.52, 0.42];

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

// A rounded, tapered lock of fur from a to b.
function lock(x: number, y: number, z: number, a: Vec3, b: Vec3, from: number, to: number): number {
	const ab: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
	const along = (x - a[0]) * ab[0] + (y - a[1]) * ab[1] + (z - a[2]) * ab[2];
	const t = clamp(along / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2));
	const away = Math.hypot(x - a[0] - t * ab[0], y - a[1] - t * ab[1], z - a[2] - t * ab[2]);
	return away - (from + (to - from) * t);
}

function mix(a: Vec3, b: Vec3, t: number): Vec3 {
	return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

// A crisp painted edge: 1 inside, 0 outside.
const EDGE = 0.003;
function inside(distance: number): number {
	return smoothstep(EDGE, -EDGE, distance);
}

// --- Head ---
const EAR_LEAN = 0.3;

function earSpace(x: number, y: number, z: number): Vec3 {
	const side = Math.abs(x) - 0.128;
	const up = y - 0.098;
	const cos = Math.cos(EAR_LEAN);
	const sin = Math.sin(EAR_LEAN);
	return [side * cos - up * sin, side * sin + up * cos, z + 0.012];
}

function headLocks(x: number, y: number, z: number): number {
	const ax = Math.abs(x);
	let d = 1;
	const jaw: [Vec3, Vec3][] = [
		[
			[0.15, -0.02, 0.0],
			[0.198, -0.062, -0.005]
		],
		[
			[0.14, -0.05, 0.04],
			[0.182, -0.108, 0.04]
		],
		[
			[0.105, -0.07, 0.08],
			[0.135, -0.138, 0.09]
		],
		[
			[0.055, -0.08, 0.105],
			[0.072, -0.154, 0.125]
		],
		[
			[0, -0.08, 0.115],
			[0, -0.158, 0.14]
		]
	];
	for (const [a, b] of jaw) d = blend(d, lock(ax, y, z, a, b, 0.062, 0.034), 0.006);
	return d;
}

const head: Field = (x, y, z) => {
	const ax = Math.abs(x);
	let d = ellipsoid(x, y, z, [0, 0.01, 0], [0.212, 0.15, 0.16]);
	d = blend(d, ellipsoid(ax, y, z, [0.095, -0.045, 0.035], [0.118, 0.085, 0.112]), 0.06);
	d = blend(d, ellipsoid(ax, y, z, [0.025, -0.048, 0.15], [0.044, 0.03, 0.034]), 0.025);
	d = blend(d, headLocks(x, y, z), 0.022);
	const [ex, ey, ez] = earSpace(x, y, z);
	const width = 0.078 * (1 - clamp(ey / 0.15) ** 1.5) ** 0.85;
	let ear = Math.max(Math.hypot(ex, ez * 2.1) - width, -ey - 0.03, ey - 0.15) * 0.6;
	ear = blend(ear, Math.hypot(ex, ey - 0.128, ez) - 0.014, 0.03);
	ear = carve(ear, ellipsoid(ex, ey, ez, [0, 0.045, 0.05], [0.05, 0.075, 0.042]), 0.008);
	d = blend(d, ear, 0.018);
	d = blend(d, lock(ax, y, z, [0, 0.13, 0.03], [0.012, 0.17, 0.062], 0.036, 0.018), 0.03);
	return d;
};

const paintHead: Paint = (x, y, z) => {
	const ax = Math.abs(x);
	const front = smoothstep(0, 0.03, z);
	let c = FUR;
	const crown = Math.atan2(y + 0.02, z + 0.02) * 0.16;
	const lengthwise = clamp((crown - 0.15) / 0.1);
	const top = Math.min(
		ax - 0.02 * Math.sqrt(lengthwise),
		Math.abs(ax - 0.066 - lengthwise * 0.012) - 0.018 * Math.sqrt(lengthwise)
	);
	if (crown > 0.15 && y > 0.02) c = mix(c, STRIPE, inside(top));
	const around = Math.atan2(ax, z + 0.02);
	const beard = y + 0.034 - 0.03 * smoothstep(0.75, 1.5, around);
	const blaze = Math.max(ax - 0.05 * clamp((0.118 - y) / 0.15) ** 0.8, y - 0.118);
	const white = blend(beard * 0.9, blaze, 0.03);
	c = mix(c, CREAM, inside(white) * front);
	c = mix(c, CREAM, inside(headLocks(x, y, z) - 0.006) * smoothstep(-0.03, -0.036, beard - 0.034));
	const [ex, ey, ez] = earSpace(x, y, z);
	const dish = ellipsoid(ex, ey, ez, [0, 0.045, 0.05], [0.052, 0.077, 0.044]);
	if (ey > 0) c = mix(c, INNER_EAR, inside(dish - 0.002));
	return c;
};

// --- Body ---
function ruff(x: number, y: number, z: number): number {
	const ax = Math.abs(x);
	let d = ellipsoid(x, y, z, [0, 0.02, 0.14], [0.155, 0.14, 0.125]);
	const rows: { turns: number[]; top: number; ring: number; drop: number }[] = [
		{ turns: [0, 0.55, 1.1, 1.65], top: 0.055, ring: 0.125, drop: 0.075 },
		{ turns: [0.28, 0.85, 1.4], top: -0.01, ring: 0.118, drop: 0.072 },
		{ turns: [0, 0.6], top: -0.06, ring: 0.09, drop: 0.075 }
	];
	for (const { turns, top, ring, drop } of rows) {
		for (const turn of turns) {
			const sx = Math.sin(turn);
			const cz = Math.cos(turn);
			const a: Vec3 = [sx * ring * 0.9, top, 0.13 + cz * ring * 0.8];
			const b: Vec3 = [sx * (ring + 0.012), top - drop, 0.13 + cz * (ring + 0.012) * 0.88];
			d = blend(d, lock(ax, y, z, a, b, 0.058, 0.032), 0.007);
		}
	}
	return d;
}

const body: Field = (x, y, z) => {
	const ax = Math.abs(x);
	let d = ellipsoid(x, y, z, [0, 0, -0.01], [0.18, 0.162, 0.225]);
	d = blend(d, ellipsoid(ax, y, z, [0.075, -0.025, -0.115], [0.118, 0.125, 0.125]), 0.05);
	return blend(d, ruff(x, y, z), 0.025);
};

const paintBody: Paint = (x, y, z) => {
	let c = FUR;
	const flank = Math.atan2(Math.abs(x), y + 0.02);
	const taper = Math.sqrt(clamp(1 - flank / 2.05));
	for (const at of [0.015, -0.075, -0.16]) {
		c = mix(c, STRIPE, inside(Math.abs(z - at + flank * 0.012) - 0.025 * taper));
	}
	c = mix(c, CREAM, inside((y + 0.108) * 0.9));
	return mix(c, CREAM, inside(ruff(x, y, z) - 0.007));
};

// --- Leg ---
const leg: Field = (x, y, z) => {
	let d = lock(x, y, z, [0, 0.015, 0], [0, -0.085, 0.004], 0.076, 0.062);
	d = blend(d, ellipsoid(x, y, z, [0, -0.1, 0.022], [0.07, 0.042, 0.08]), 0.02);
	for (const toe of [-0.021, 0.021]) {
		d = carve(d, lock(x, y, z, [toe, -0.075, 0.094], [toe, -0.12, 0.104], 0.0045, 0.0045), 0.008);
	}
	return Math.max(d, -y - 0.135);
};

const paintLeg: Paint = (_x, y) => mix(FUR, CREAM, inside(y - 0.02));

// --- Tail: four joints that overlap into one plume ---
const TAIL_GIRTHS = [0.078, 0.118, 0.15, 0.142];
const TAIL_BACK = -0.05;

function tailField(index: number): Field {
	const girth = TAIL_GIRTHS[index];
	const tip = index === TAIL_GIRTHS.length - 1;
	return (x, y, z) => {
		let d = ellipsoid(x, y, z, [0, 0, TAIL_BACK], [girth, girth, tip ? 0.14 : 0.12]);
		if (index < 2) return d;
		for (let step = 0; step < 8; step++) {
			const turn = ((step + index * 0.5) / 8) * Math.PI * 2;
			const sx = Math.cos(turn) * girth;
			const sy = Math.sin(turn) * girth;
			const end = tip ? 0.3 : 0.62;
			const a: Vec3 = [sx * 0.52, sy * 0.52, TAIL_BACK + 0.02];
			const b: Vec3 = [sx * end, sy * end, TAIL_BACK - (tip ? 0.135 : 0.1)];
			d = blend(d, lock(x, y, z, a, b, girth * 0.52, tip ? 0.045 : 0.05), 0.007);
		}
		// One lock on the axis, so that the plume ends in a point instead of a dimple.
		if (tip) d = blend(d, ellipsoid(x, y, z, [0, 0, TAIL_BACK - 0.13], [0.06, 0.06, 0.07]), 0.02);
		return d;
	};
}

function paintTail(index: number): Paint {
	if (index === TAIL_GIRTHS.length - 1) return () => CREAM;
	return (_x, _y, z) => mix(FUR, STRIPE, inside(Math.abs(z - TAIL_BACK + 0.004) - 0.024));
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
		max: [0.1, 0.12, 0.13],
		cell: 0.007
	},
	...TAIL_GIRTHS.map((_, index) => ({
		name: `tail-${index}`,
		field: tailField(index),
		paint: paintTail(index),
		min: [-0.21, -0.21, -0.27] as Vec3,
		max: [0.21, 0.21, 0.15] as Vec3,
		cell: 0.01
	}))
];

const document = new Document();
const buffer = document.createBuffer();
const material = document.createMaterial('cat').setMetallicFactor(0).setRoughnessFactor(1);
const scene = document.createScene();
for (const part of parts) {
	const { positions, indices } = sculpt(part);
	const { normals, colors } = finish(part, positions);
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
