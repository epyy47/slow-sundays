import {
	Box3,
	BufferAttribute,
	BufferGeometry,
	Euler,
	Matrix4,
	Mesh,
	Quaternion,
	Vector3,
	type InterleavedBufferAttribute,
	type Object3D
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export interface BakePlacement {
	model: string;
	x: number;
	y: number;
	z: number;
	turn: number;
	scale: number;
}

type SourceAttribute = BufferAttribute | InterleavedBufferAttribute;

// --- Attributes ---
function toFloat(source: SourceAttribute, itemSize: 2 | 3): BufferAttribute {
	const array = new Float32Array(source.count * itemSize);
	for (let index = 0; index < source.count; index++) {
		array[index * itemSize] = source.getX(index);
		array[index * itemSize + 1] = source.getY(index);
		if (itemSize === 3) array[index * itemSize + 2] = source.getZ(index);
	}
	return new BufferAttribute(array, itemSize);
}

function sequence(count: number): number[] {
	return Array.from({ length: count }, (_, index) => index);
}

function toPlain(source: BufferGeometry): BufferGeometry {
	const position = source.getAttribute('position');
	const normal = source.getAttribute('normal') as SourceAttribute | undefined;
	const uv = source.getAttribute('uv') as SourceAttribute | undefined;
	const plain = new BufferGeometry();
	plain.setAttribute('position', toFloat(position, 3));
	plain.setAttribute(
		'uv',
		uv ? toFloat(uv, 2) : new BufferAttribute(new Float32Array(position.count * 2), 2)
	);
	plain.setIndex(source.index ? Array.from(source.index.array) : sequence(position.count));
	if (normal) plain.setAttribute('normal', toFloat(normal, 3));
	else plain.computeVertexNormals();
	return plain;
}

// --- Model ---
export function flattenModel(root: Object3D): BufferGeometry {
	const parts: BufferGeometry[] = [];
	root.updateWorldMatrix(true, true);
	root.traverse((node) => {
		if (!(node instanceof Mesh)) return;
		const part = toPlain(node.geometry as BufferGeometry);
		part.applyMatrix4(node.matrixWorld);
		parts.push(part);
	});
	const merged = mergeGeometries(parts, false);
	for (const part of parts) part.dispose();
	centreFootprint(merged);
	return merged;
}

function centreFootprint(geometry: BufferGeometry): void {
	const box = new Box3().setFromBufferAttribute(
		geometry.getAttribute('position') as BufferAttribute
	);
	const centre = box.getCenter(new Vector3());
	geometry.translate(-centre.x, 0, -centre.z);
}

// --- Placements ---
export function bakePlacements(
	sources: ReadonlyMap<string, BufferGeometry>,
	placements: readonly BakePlacement[]
): BufferGeometry {
	const matrix = new Matrix4();
	const position = new Vector3();
	const quaternion = new Quaternion();
	const euler = new Euler();
	const scale = new Vector3();
	const parts: BufferGeometry[] = [];

	for (const placement of placements) {
		const source = sources.get(placement.model);
		if (source === undefined) continue;
		position.set(placement.x, placement.y, placement.z);
		quaternion.setFromEuler(euler.set(0, placement.turn, 0));
		scale.setScalar(placement.scale);
		const part = source.clone();
		part.applyMatrix4(matrix.compose(position, quaternion, scale));
		parts.push(part);
	}

	if (parts.length === 0) return new BufferGeometry();
	const merged = mergeGeometries(parts, false);
	for (const part of parts) part.dispose();
	merged.computeBoundingBox();
	merged.computeBoundingSphere();
	return merged;
}
