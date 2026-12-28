import { describe, expect, it } from 'vitest';
import { inflate, parseMtl, parseObj, smoothGeometry } from './obj.ts';

describe('parseMtl', () => {
	it('reads the diffuse colour of each material', () => {
		const mtl = [
			'# Blender MTL File',
			'newmtl Green',
			'Ns 96.078431',
			'Kd 0.185317 0.358380 0.101168',
			'Ks 0.5 0.5 0.5',
			'',
			'newmtl Orange',
			'Kd 1.0 0.5 0.0'
		].join('\n');
		expect(parseMtl(mtl)).toEqual({
			Green: { diffuse: [0.185317, 0.35838, 0.101168] },
			Orange: { diffuse: [1, 0.5, 0] }
		});
	});

	it('handles CRLF line endings', () => {
		expect(parseMtl('newmtl A\r\nKd 0.1 0.2 0.3\r\n')).toEqual({
			A: { diffuse: [0.1, 0.2, 0.3] }
		});
	});

	it('gives a material with no Kd a white diffuse', () => {
		expect(parseMtl('newmtl A\n')).toEqual({ A: { diffuse: [1, 1, 1] } });
	});
});

describe('parseObj', () => {
	it('reads positions, normals and a triangle', () => {
		const obj = [
			'mtllib a.mtl',
			'o Thing',
			'v 0 0 0',
			'v 1 0 0',
			'v 0 1 0',
			'vn 0 0 1',
			'usemtl Green',
			's off',
			'f 1//1 2//1 3//1'
		].join('\n');
		expect(parseObj(obj)).toEqual({
			positions: [
				[0, 0, 0],
				[1, 0, 0],
				[0, 1, 0]
			],
			normals: [[0, 0, 1]],
			groups: [
				{
					material: 'Green',
					corners: [
						{ position: 0, normal: 0 },
						{ position: 1, normal: 0 },
						{ position: 2, normal: 0 }
					]
				}
			]
		});
	});

	it('splits a quad into two triangles as a fan', () => {
		const obj = 'v 0 0 0\nv 1 0 0\nv 1 1 0\nv 0 1 0\nusemtl A\nf 1 2 3 4\n';
		const mesh = parseObj(obj);
		expect(mesh.groups[0].corners.map((corner) => corner.position)).toEqual([0, 1, 2, 0, 2, 3]);
		expect(mesh.groups[0].corners[0].normal).toBeNull();
	});

	it('splits a pentagon into three triangles', () => {
		const obj = 'v 0 0 0\nv 1 0 0\nv 2 1 0\nv 1 2 0\nv 0 1 0\nusemtl A\nf 1 2 3 4 5\n';
		expect(parseObj(obj).groups[0].corners).toHaveLength(9);
	});

	it('reads the v/vt/vn and v/vt corner forms', () => {
		const obj =
			'v 0 0 0\nv 1 0 0\nv 0 1 0\nvn 0 0 1\nusemtl A\nf 1/1/1 2/2/1 3/3/1\nf 1/1 2/2 3/3\n';
		const corners = parseObj(obj).groups[0].corners;
		expect(corners[0]).toEqual({ position: 0, normal: 0 });
		expect(corners[3]).toEqual({ position: 0, normal: null });
	});

	it('resolves negative indices from the end', () => {
		const obj = 'v 0 0 0\nv 1 0 0\nv 0 1 0\nvn 0 0 1\nusemtl A\nf -3//-1 -2//-1 -1//-1\n';
		expect(parseObj(obj).groups[0].corners).toEqual([
			{ position: 0, normal: 0 },
			{ position: 1, normal: 0 },
			{ position: 2, normal: 0 }
		]);
	});

	it('groups faces by material and merges a repeated material', () => {
		const obj = [
			'v 0 0 0',
			'v 1 0 0',
			'v 0 1 0',
			'usemtl A',
			'f 1 2 3',
			'usemtl B',
			'f 1 2 3',
			'usemtl A',
			'f 3 2 1'
		].join('\n');
		const mesh = parseObj(obj);
		expect(mesh.groups.map((group) => group.material)).toEqual(['A', 'B']);
		expect(mesh.groups[0].corners).toHaveLength(6);
		expect(mesh.groups[1].corners).toHaveLength(3);
	});

	it('puts faces with no usemtl in a default group', () => {
		expect(parseObj('v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3\n').groups[0].material).toBe('default');
	});

	it('handles CRLF line endings and extra spaces', () => {
		const obj = 'v  0 0 0\r\nv 1 0 0\r\nv 0 1 0\r\nusemtl A\r\nf 1 2  3\r\n';
		const mesh = parseObj(obj);
		expect(mesh.positions).toHaveLength(3);
		expect(mesh.groups[0].material).toBe('A');
		expect(mesh.groups[0].corners).toHaveLength(3);
	});

	it('throws on a face that points at a missing vertex', () => {
		expect(() => parseObj('v 0 0 0\nf 1 2 3\n')).toThrow(/line 2/);
	});
});

describe('smoothGeometry', () => {
	it('shares vertices by position and averages the face normals', () => {
		const obj = ['v 0 0 0', 'v 1 0 0', 'v 0 1 0', 'v 0 0 1', 'usemtl A', 'f 1 2 3', 'f 1 4 2'].join(
			'\n'
		);
		const [geometry] = smoothGeometry(parseObj(obj));
		expect(geometry.material).toBe('A');
		expect(geometry.positions).toHaveLength(4 * 3);
		expect(geometry.indices).toEqual([0, 1, 2, 0, 3, 1]);
		const shared = geometry.normals.slice(0, 3);
		expect(shared[0]).toBeCloseTo(0);
		expect(shared[1]).toBeCloseTo(Math.SQRT1_2);
		expect(shared[2]).toBeCloseTo(Math.SQRT1_2);
		expect(geometry.normals.slice(6, 9)).toEqual([0, 0, 1]);
	});

	it('smooths across a material seam', () => {
		const obj = [
			'v 0 0 0',
			'v 1 0 0',
			'v 0 1 0',
			'v 0 0 1',
			'usemtl A',
			'f 1 2 3',
			'usemtl B',
			'f 1 4 2'
		].join('\n');
		const [a, b] = smoothGeometry(parseObj(obj));
		expect(a.positions).toHaveLength(9);
		expect(b.positions).toHaveLength(9);
		expect(a.normals[1]).toBeCloseTo(Math.SQRT1_2);
		expect(b.normals[2]).toBeCloseTo(Math.SQRT1_2);
	});

	it('drops zero-area triangles', () => {
		const obj = 'v 0 0 0\nv 1 0 0\nv 2 0 0\nv 0 1 0\nusemtl A\nf 1 2 3\nf 1 2 4\n';
		const [geometry] = smoothGeometry(parseObj(obj));
		expect(geometry.indices).toHaveLength(3);
		expect(geometry.positions).toHaveLength(9);
	});
});

describe('inflate', () => {
	const tetrahedron = [
		'v 1 1 1',
		'v -1 -1 1',
		'v -1 1 -1',
		'v 1 -1 -1',
		'f 1 2 4',
		'f 1 4 3',
		'f 1 3 2',
		'f 2 3 4'
	].join('\n');

	it('moves each vertex of a closed solid outwards by the amount', () => {
		const mesh = parseObj(tetrahedron);
		const grown = inflate(mesh, 0.5);
		const before = Math.hypot(...mesh.positions[0]);
		for (const position of grown.positions) {
			expect(Math.hypot(...position)).toBeCloseTo(before + 0.5, 5);
		}
		expect(grown.groups).toEqual(mesh.groups);
	});

	it('moves duplicate vertices at the same place together', () => {
		const mesh = parseObj(`${tetrahedron}\nv 1 1 1\nf 5 2 4`);
		const grown = inflate(mesh, 0.5);
		expect(grown.positions[4]).toEqual(grown.positions[0]);
	});

	it('leaves the mesh as it is for an amount of 0', () => {
		const mesh = parseObj(tetrahedron);
		expect(inflate(mesh, 0).positions).toEqual(mesh.positions);
	});
});
