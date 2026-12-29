import {
	BufferGeometry,
	DoubleSide,
	DynamicDrawUsage,
	Float32BufferAttribute,
	InstancedBufferAttribute,
	InstancedMesh,
	MeshBasicMaterial,
	Shape,
	ShapeGeometry
} from 'three';
import { SHAPES, type Shape as ShapeName } from '#lib/effects/recipes.ts';

interface Outline {
	positions: number[];
	indices: number[];
}

const PUFF_SIDES = 8;
const SPARK_POINTS = 4;
const SPARK_INNER = 0.17;
const LEAF_WIDTH = 0.28;
const DASH_HEIGHT = 0.09;
const HEART_SEGMENTS = 5;
const RENDER_ORDER = 3;

// --- Outlines ---
function fan(radii: number[]): Outline {
	const positions = [0, 0, 0];
	const indices: number[] = [];
	radii.forEach((radius, point) => {
		const angle = Math.PI / 2 + (point / radii.length) * Math.PI * 2;
		positions.push(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
		indices.push(0, point + 1, ((point + 1) % radii.length) + 1);
	});
	return { positions, indices };
}

function diamond(halfWidth: number, halfHeight: number): Outline {
	return {
		positions: [0, halfHeight, 0, -halfWidth, 0, 0, 0, -halfHeight, 0, halfWidth, 0, 0],
		indices: [0, 1, 2, 0, 2, 3]
	};
}

function heart(): Outline {
	const shape = new Shape();
	shape.moveTo(0, -0.5);
	shape.bezierCurveTo(-0.9, 0.1, -0.5, 0.75, 0, 0.3);
	shape.bezierCurveTo(0.5, 0.75, 0.9, 0.1, 0, -0.5);
	const geometry = new ShapeGeometry(shape, HEART_SEGMENTS);
	const outline = {
		positions: Array.from(geometry.getAttribute('position').array),
		indices: Array.from(geometry.getIndex()?.array ?? [])
	};
	geometry.dispose();
	return outline;
}

const outlines: Record<ShapeName, () => Outline> = {
	puff: () => fan(Array.from({ length: PUFF_SIDES }, () => 0.5)),
	leaf: () => diamond(LEAF_WIDTH, 0.5),
	spark: () =>
		fan(Array.from({ length: SPARK_POINTS * 2 }, (_, point) => (point % 2 ? SPARK_INNER : 0.5))),
	heart,
	dash: () => diamond(0.5, DASH_HEIGHT)
};

// --- Geometry ---
function buildGeometry(capacity: number): BufferGeometry {
	const positions: number[] = [];
	const shapes: number[] = [];
	const indices: number[] = [];
	SHAPES.forEach((name, shape) => {
		const outline = outlines[name]();
		const base = positions.length / 3;
		positions.push(...outline.positions);
		for (let vertex = 0; vertex < outline.positions.length / 3; vertex++) shapes.push(shape);
		for (const index of outline.indices) indices.push(base + index);
	});
	const geometry = new BufferGeometry();
	geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
	geometry.setAttribute('particleShape', new Float32BufferAttribute(shapes, 1));
	geometry.setIndex(indices);
	const look = new InstancedBufferAttribute(new Float32Array(capacity * 2), 2);
	look.setUsage(DynamicDrawUsage);
	geometry.setAttribute('particleLook', look);
	return geometry;
}

// --- Material ---
function buildMaterial(): MeshBasicMaterial {
	const material = new MeshBasicMaterial({
		transparent: true,
		depthWrite: false,
		side: DoubleSide
	});
	material.onBeforeCompile = (shader) => {
		shader.vertexShader = shader.vertexShader
			.replace(
				'#include <common>',
				'#include <common>\nattribute float particleShape;\nattribute vec2 particleLook;'
			)
			.replace('#include <color_vertex>', '#include <color_vertex>\nvColor.a *= particleLook.y;')
			.replace(
				'#include <begin_vertex>',
				'#include <begin_vertex>\ntransformed *= step( abs( particleShape - particleLook.x ), 0.5 );'
			);
	};
	return material;
}

// --- Mesh ---
export interface ParticleMesh {
	mesh: InstancedMesh<BufferGeometry, MeshBasicMaterial>;
	look: InstancedBufferAttribute;
	colour: InstancedBufferAttribute;
	dispose: () => void;
}

export function buildParticleMesh(capacity: number): ParticleMesh {
	const geometry = buildGeometry(capacity);
	const material = buildMaterial();
	const mesh = new InstancedMesh(geometry, material, capacity);
	const colour = new InstancedBufferAttribute(new Float32Array(capacity * 3), 3);
	colour.setUsage(DynamicDrawUsage);
	mesh.instanceColor = colour;
	mesh.instanceMatrix.setUsage(DynamicDrawUsage);
	mesh.count = 0;
	mesh.visible = false;
	mesh.frustumCulled = false;
	mesh.renderOrder = RENDER_ORDER;
	return {
		mesh,
		look: geometry.getAttribute('particleLook') as InstancedBufferAttribute,
		colour,
		dispose: () => {
			geometry.dispose();
			material.dispose();
			mesh.dispose();
		}
	};
}
