// --- Types ---

export type Vec3 = [number, number, number];

export interface MtlMaterial {
	diffuse: Vec3;
}

export interface ObjCorner {
	position: number;
	normal: number | null;
}

export interface ObjGroup {
	material: string;
	corners: ObjCorner[];
}

export interface ObjMesh {
	positions: Vec3[];
	normals: Vec3[];
	groups: ObjGroup[];
}

export interface Geometry {
	material: string;
	positions: number[];
	normals: number[];
	indices: number[];
}

export const DEFAULT_MATERIAL = 'default';

// --- Lines ---

function tokenLines(text: string): { tokens: string[]; line: number }[] {
	return text
		.split(/\r?\n/)
		.map((raw, index) => ({ tokens: raw.trim().split(/\s+/), line: index + 1 }))
		.filter(({ tokens }) => tokens[0] !== '' && !tokens[0].startsWith('#'));
}

function vec3(tokens: string[], line: number): Vec3 {
	const values = tokens.slice(1, 4).map(Number);
	if (values.length !== 3 || values.some((value) => !Number.isFinite(value))) {
		throw new Error(`line ${line}: expected 3 numbers`);
	}
	return [values[0], values[1], values[2]];
}

// --- MTL ---

export function parseMtl(text: string): Record<string, MtlMaterial> {
	const materials: Record<string, MtlMaterial> = {};
	let current: MtlMaterial | null = null;
	for (const { tokens, line } of tokenLines(text)) {
		if (tokens[0] === 'newmtl') {
			current = { diffuse: [1, 1, 1] };
			materials[tokens.slice(1).join(' ')] = current;
		} else if (tokens[0] === 'Kd' && current) {
			current.diffuse = vec3(tokens, line);
		}
	}
	return materials;
}

// --- OBJ ---

function resolveIndex(token: string | undefined, count: number, line: number): number | null {
	if (token === undefined || token === '') return null;
	const value = Number(token);
	const index = value < 0 ? count + value : value - 1;
	if (!Number.isInteger(index) || index < 0 || index >= count) {
		throw new Error(`line ${line}: index ${token} is out of range`);
	}
	return index;
}

export function parseObj(text: string): ObjMesh {
	const positions: Vec3[] = [];
	const normals: Vec3[] = [];
	const groups = new Map<string, ObjGroup>();
	let material = DEFAULT_MATERIAL;

	for (const { tokens, line } of tokenLines(text)) {
		const keyword = tokens[0];
		if (keyword === 'v') {
			positions.push(vec3(tokens, line));
		} else if (keyword === 'vn') {
			normals.push(vec3(tokens, line));
		} else if (keyword === 'usemtl') {
			material = tokens.slice(1).join(' ') || DEFAULT_MATERIAL;
		} else if (keyword === 'f') {
			const corners = tokens.slice(1).map((token): ObjCorner => {
				const parts = token.split('/');
				const position = resolveIndex(parts[0], positions.length, line);
				if (position === null) throw new Error(`line ${line}: face corner has no vertex`);
				return { position, normal: resolveIndex(parts[2], normals.length, line) };
			});
			if (corners.length < 3) throw new Error(`line ${line}: face has fewer than 3 corners`);
			let group = groups.get(material);
			if (!group) {
				group = { material, corners: [] };
				groups.set(material, group);
			}
			for (let i = 1; i < corners.length - 1; i += 1) {
				group.corners.push(corners[0], corners[i], corners[i + 1]);
			}
		}
	}

	return { positions, normals, groups: [...groups.values()] };
}

// --- Smooth normals ---

function faceNormal(a: Vec3, b: Vec3, c: Vec3): Vec3 {
	const u: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
	const v: Vec3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
	return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
}

function normalise(vector: Vec3): Vec3 {
	const length = Math.hypot(vector[0], vector[1], vector[2]);
	return length === 0 ? [0, 1, 0] : [vector[0] / length, vector[1] / length, vector[2] / length];
}

// --- Inflate ---

function placeKey(position: Vec3): string {
	return position.map((value) => value.toFixed(5)).join(',');
}

export function inflate(mesh: ObjMesh, amount: number): ObjMesh {
	if (amount === 0) return mesh;
	const sums = new Map<string, Vec3>();
	for (const group of mesh.groups) {
		for (let i = 0; i < group.corners.length; i += 3) {
			const [a, b, c] = [0, 1, 2].map(
				(offset) => mesh.positions[group.corners[i + offset].position]
			);
			const normal = faceNormal(a, b, c);
			for (const position of [a, b, c]) {
				const key = placeKey(position);
				const sum = sums.get(key) ?? [0, 0, 0];
				sum[0] += normal[0];
				sum[1] += normal[1];
				sum[2] += normal[2];
				sums.set(key, sum);
			}
		}
	}
	const positions = mesh.positions.map((position): Vec3 => {
		const sum = sums.get(placeKey(position));
		if (sum === undefined) return position;
		const normal = normalise(sum);
		return [
			position[0] + normal[0] * amount,
			position[1] + normal[1] * amount,
			position[2] + normal[2] * amount
		];
	});
	return { ...mesh, positions };
}

export function smoothGeometry(mesh: ObjMesh): Geometry[] {
	const sums: Vec3[] = mesh.positions.map(() => [0, 0, 0]);
	const kept = mesh.groups.map((group) => {
		const triangles: number[] = [];
		for (let i = 0; i < group.corners.length; i += 3) {
			const [a, b, c] = [0, 1, 2].map((offset) => group.corners[i + offset].position);
			const normal = faceNormal(mesh.positions[a], mesh.positions[b], mesh.positions[c]);
			if (Math.hypot(normal[0], normal[1], normal[2]) === 0) continue;
			for (const index of [a, b, c]) {
				sums[index][0] += normal[0];
				sums[index][1] += normal[1];
				sums[index][2] += normal[2];
			}
			triangles.push(a, b, c);
		}
		return { material: group.material, triangles };
	});

	return kept.map(({ material, triangles }) => {
		const remap = new Map<number, number>();
		const geometry: Geometry = { material, positions: [], normals: [], indices: [] };
		for (const source of triangles) {
			let index = remap.get(source);
			if (index === undefined) {
				index = remap.size;
				remap.set(source, index);
				geometry.positions.push(...mesh.positions[source]);
				geometry.normals.push(...normalise(sums[source]));
			}
			geometry.indices.push(index);
		}
		return geometry;
	});
}
