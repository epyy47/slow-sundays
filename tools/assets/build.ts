import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join as joinPath, resolve } from 'node:path';
import { Document, Logger, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import {
	dedup,
	flatten,
	getBounds,
	join,
	meshopt,
	prune,
	textureCompress,
	weld
} from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import { format, resolveConfig } from 'prettier';
import sharp from 'sharp';
import { BUDGETS, checkBudgets } from './budgets.ts';
import { inflate, parseObj, smoothGeometry } from './obj.ts';
import { swatchUv, validateSwatches, type SwatchTable } from './swatches.ts';

// --- Paths ---

const ROOT = resolve(import.meta.dirname, '../..');
const SOURCE_DIR = resolve(ROOT, 'tools/assets/source');
const SOURCES_FILE = resolve(ROOT, 'tools/assets/sources.json');
const SWATCHES_FILE = resolve(ROOT, 'tools/assets/swatches.json');
const STATIC_DIR = resolve(ROOT, 'static');
const ASSETS_DIR = resolve(STATIC_DIR, 'assets');
const MODELS_DIR = resolve(ASSETS_DIR, 'models');
const MANIFEST_FILE = resolve(ROOT, 'src/lib/assets/manifest.ts');

// --- Atlas ---

const ATLAS_SOURCE = 'kaykit-medieval-hexagon/hexagons_medieval.png';
const ATLAS_URI = 'hexagons_medieval.png';
const ATLAS_MATERIAL = 'atlas';
const OBJ_INFLATE = 0.022;
const ATLAS_OUTPUT = 'assets/textures/atlas.webp';
const TEXTURE_MAX_SIZE = 1024;

// --- Types ---

interface Source {
	id: string;
	pack: string;
	packUrl: string;
	licence: string;
	source: string;
	output: string;
}

type Vec3 = [number, number, number];

interface Built {
	id: string;
	path: string;
	bytes: number;
	triangles: number;
	bounds: { min: Vec3; max: Vec3 };
	usesAtlas: boolean;
	pack: string;
}

// --- Sources ---

const SOURCE_KEYS = ['id', 'pack', 'packUrl', 'licence', 'source', 'output'] as const;

function isSource(value: unknown): value is Source {
	if (typeof value !== 'object' || value === null) return false;
	const record = value as Record<string, unknown>;
	return SOURCE_KEYS.every((key) => typeof record[key] === 'string' && record[key] !== '');
}

async function loadSources(): Promise<Source[]> {
	const parsed: unknown = JSON.parse(await readFile(SOURCES_FILE, 'utf8'));
	if (!Array.isArray(parsed)) throw new Error('sources.json must be an array');
	const sources: Source[] = [];
	const ids = new Set<string>();
	const outputs = new Set<string>();
	for (const entry of parsed as unknown[]) {
		if (!isSource(entry)) throw new Error(`sources.json: bad entry ${JSON.stringify(entry)}`);
		if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(entry.id)) {
			throw new Error(`sources.json: id ${entry.id} is not kebab-case`);
		}
		if (ids.has(entry.id)) throw new Error(`sources.json: duplicate id ${entry.id}`);
		if (outputs.has(entry.output)) {
			throw new Error(`sources.json: duplicate output ${entry.output}`);
		}
		if (!/^assets\/models\/[a-z0-9-]+\.glb$/.test(entry.output)) {
			throw new Error(`sources.json: output ${entry.output} is outside assets/models`);
		}
		if (
			!/^[A-Za-z0-9_-]+$/.test(entry.pack) ||
			!/^[A-Za-z0-9_-]+\.(gltf|obj)$/.test(entry.source)
		) {
			throw new Error(`sources.json: bad pack or source for ${entry.id}`);
		}
		ids.add(entry.id);
		outputs.add(entry.output);
		sources.push(entry);
	}
	return sources;
}

// --- Readers ---

async function loadSwatches(): Promise<SwatchTable> {
	return validateSwatches(JSON.parse(await readFile(SWATCHES_FILE, 'utf8')));
}

async function readObj(file: string, id: string, swatches: SwatchTable): Promise<Document> {
	const mesh = inflate(parseObj(await readFile(file, 'utf8')), OBJ_INFLATE);

	const document = new Document();
	const buffer = document.createBuffer();
	const gltfMesh = document.createMesh();
	const material = document
		.createMaterial(ATLAS_MATERIAL)
		.setMetallicFactor(0)
		.setRoughnessFactor(1)
		.setDoubleSided(true);
	for (const geometry of smoothGeometry(mesh)) {
		if (geometry.indices.length === 0) continue;
		const [u, v] = swatchUv(swatches, id, geometry.material);
		const count = geometry.positions.length / 3;
		const uvs = new Float32Array(count * 2);
		for (let i = 0; i < count; i += 1) {
			uvs[i * 2] = u;
			uvs[i * 2 + 1] = v;
		}
		const texcoord = document.createAccessor().setType('VEC2').setArray(uvs).setBuffer(buffer);
		const position = document
			.createAccessor()
			.setType('VEC3')
			.setArray(new Float32Array(geometry.positions))
			.setBuffer(buffer);
		const normal = document
			.createAccessor()
			.setType('VEC3')
			.setArray(new Float32Array(geometry.normals))
			.setBuffer(buffer);
		const indices = document
			.createAccessor()
			.setType('SCALAR')
			.setArray(new Uint32Array(geometry.indices))
			.setBuffer(buffer);
		gltfMesh.addPrimitive(
			document
				.createPrimitive()
				.setAttribute('POSITION', position)
				.setAttribute('NORMAL', normal)
				.setAttribute('TEXCOORD_0', texcoord)
				.setIndices(indices)
				.setMaterial(material)
		);
	}
	const node = document.createNode().setMesh(gltfMesh);
	document.getRoot().setDefaultScene(document.createScene().addChild(node));
	return document;
}

// --- Atlas ---

function detachAtlas(document: Document): boolean {
	let usesAtlas = false;
	for (const material of document.getRoot().listMaterials()) {
		const texture = material.getBaseColorTexture();
		if (texture?.getURI() === ATLAS_URI) {
			material.setBaseColorTexture(null);
			usesAtlas = true;
		}
	}
	for (const texture of document.getRoot().listTextures()) {
		if (texture.getURI() === ATLAS_URI) texture.dispose();
	}
	return usesAtlas;
}

async function writeAtlas(): Promise<void> {
	const output = resolve(STATIC_DIR, ATLAS_OUTPUT);
	await mkdir(dirname(output), { recursive: true });
	await sharp(resolve(SOURCE_DIR, ATLAS_SOURCE))
		.resize(TEXTURE_MAX_SIZE, TEXTURE_MAX_SIZE, { fit: 'inside', withoutEnlargement: true })
		.webp({ lossless: true, effort: 6 })
		.toFile(output);
}

// --- Stats ---

function countTriangles(document: Document): number {
	let triangles = 0;
	for (const mesh of document.getRoot().listMeshes()) {
		for (const primitive of mesh.listPrimitives()) {
			const count =
				primitive.getIndices()?.getCount() ?? primitive.getAttribute('POSITION')?.getCount() ?? 0;
			triangles += count / 3;
		}
	}
	return triangles;
}

function round(value: number): number {
	return Math.round(value * 10_000) / 10_000;
}

function measureBounds(document: Document): { min: Vec3; max: Vec3 } {
	const scene = document.getRoot().getDefaultScene() ?? document.getRoot().listScenes()[0];
	if (!scene) throw new Error('model has no scene');
	const { min, max } = getBounds(scene);
	return {
		min: [round(min[0]), round(min[1]), round(min[2])],
		max: [round(max[0]), round(max[1]), round(max[2])]
	};
}

async function directoryBytes(directory: string): Promise<number> {
	let total = 0;
	for (const entry of await readdir(directory, { withFileTypes: true })) {
		const path = joinPath(directory, entry.name);
		total += entry.isDirectory() ? await directoryBytes(path) : (await stat(path)).size;
	}
	return total;
}

// --- Model ---

async function buildModel(io: NodeIO, source: Source, swatches: SwatchTable): Promise<Built> {
	const input = resolve(SOURCE_DIR, source.pack, source.source);
	const recoloured = source.source.endsWith('.obj');
	const document = recoloured ? await readObj(input, source.id, swatches) : await io.read(input);
	document.setLogger(new Logger(Logger.Verbosity.WARN));
	const usesAtlas = detachAtlas(document) || recoloured;

	await document.transform(
		dedup(),
		prune({ keepAttributes: true }),
		weld(),
		flatten(),
		join(),
		textureCompress({
			encoder: sharp,
			targetFormat: 'webp',
			resize: [TEXTURE_MAX_SIZE, TEXTURE_MAX_SIZE]
		})
	);
	const triangles = countTriangles(document);
	const bounds = measureBounds(document);
	await document.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' }));

	const glb = await io.writeBinary(document);
	const output = resolve(STATIC_DIR, source.output);
	await mkdir(dirname(output), { recursive: true });
	await writeFile(output, glb);

	return {
		id: source.id,
		path: source.output,
		bytes: glb.byteLength,
		triangles,
		bounds,
		usesAtlas,
		pack: source.pack
	};
}

// --- Manifest ---

async function writeManifest(built: Built[]): Promise<void> {
	const packs = [...new Set(built.map((model) => model.pack))].sort();
	const entries = built
		.map(({ id, ...entry }) => `${JSON.stringify(id)}: ${JSON.stringify(entry)}`)
		.join(',\n');
	const text = `// --- Generated by tools/assets/build.ts (pnpm assets). Do not edit. ---

export type PackId = ${packs.map((pack) => JSON.stringify(pack)).join(' | ')};

export interface ModelEntry {
	path: string;
	bytes: number;
	triangles: number;
	bounds: {
		min: readonly [number, number, number];
		max: readonly [number, number, number];
	};
	usesAtlas: boolean;
	pack: PackId;
}

export const ATLAS_PATH = ${JSON.stringify(ATLAS_OUTPUT)};

export const models = {
${entries}
} as const satisfies Record<string, ModelEntry>;

export type ModelId = keyof typeof models;
`;
	const config = await resolveConfig(MANIFEST_FILE);
	await writeFile(MANIFEST_FILE, await format(text, { ...config, filepath: MANIFEST_FILE }));
}

// --- Report ---

function printReport(built: Built[], totalBytes: number): void {
	const width = Math.max(...built.map((model) => model.id.length), 5);
	const row = (id: string, bytes: string, triangles: string) =>
		`${id.padEnd(width)}  ${bytes.padStart(9)}  ${triangles.padStart(9)}`;
	console.log(row('id', 'bytes', 'triangles'));
	console.log(row('-'.repeat(width), '-'.repeat(9), '-'.repeat(9)));
	for (const model of built) {
		console.log(row(model.id, String(model.bytes), String(model.triangles)));
	}
	const modelBytes = built.reduce((sum, model) => sum + model.bytes, 0);
	const triangles = built.reduce((sum, model) => sum + model.triangles, 0);
	console.log(row('-'.repeat(width), '-'.repeat(9), '-'.repeat(9)));
	console.log(row(`${built.length} models`, String(modelBytes), String(triangles)));
	console.log(`static/assets total: ${totalBytes} bytes (limit ${BUDGETS.totalBytes})`);
}

// --- Main ---

async function main(): Promise<void> {
	const sources = await loadSources();
	const swatches = await loadSwatches();
	await MeshoptEncoder.ready;
	const io = new NodeIO()
		.registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
		.registerDependencies({ 'meshopt.encoder': MeshoptEncoder });

	await rm(MODELS_DIR, { recursive: true, force: true });
	const built: Built[] = [];
	for (const source of sources) {
		built.push(await buildModel(io, source, swatches));
	}
	if (built.some((model) => model.usesAtlas)) await writeAtlas();
	await writeManifest(built);

	const totalBytes = await directoryBytes(ASSETS_DIR);
	printReport(built, totalBytes);

	const violations = checkBudgets(built, totalBytes);
	if (violations.length > 0) {
		console.error(`\nOver budget:\n${violations.map((line) => `  ${line}`).join('\n')}`);
		process.exitCode = 1;
	}
}

await main();
