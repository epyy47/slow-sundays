import {
	BufferAttribute,
	type BufferGeometry,
	Color,
	ConeGeometry,
	CylinderGeometry,
	ExtrudeGeometry,
	LatheGeometry,
	Shape,
	SphereGeometry,
	TorusGeometry,
	Vector2
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type Triple = [number, number, number];

export interface Placement {
	at?: Triple;
	turn?: Triple;
	scale?: Triple;
}

// Rounded edges only get extra detail where they are big enough to see.
const SOFT_RADIUS = 0.09;

// Darkens a shape towards its base, so that furniture settles onto the floor.
const BASE_SHADE = 0.86;

function finish(source: BufferGeometry, colour: string, place: Placement, shade = true) {
	const geometry = source.getIndex() ? source.toNonIndexed() : source;
	geometry.deleteAttribute('uv');
	geometry.computeBoundingBox();
	const { min, max } = geometry.boundingBox!;
	const position = geometry.getAttribute('position');
	const colours = new Float32Array(position.count * 3);
	const base = new Color(colour);
	for (let index = 0; index < position.count; index++) {
		const height = (position.getY(index) - min.y) / (max.y - min.y || 1);
		const light = shade ? BASE_SHADE + (1 - BASE_SHADE) * Math.min(1, height * 1.6) : 1;
		colours[index * 3] = base.r * light;
		colours[index * 3 + 1] = base.g * light * (shade ? 0.985 + 0.015 * light : 1);
		colours[index * 3 + 2] = base.b * light;
	}
	geometry.setAttribute('color', new BufferAttribute(colours, 3));
	const { at = [0, 0, 0], turn = [0, 0, 0], scale = [1, 1, 1] } = place;
	geometry.scale(...scale);
	geometry.rotateZ(turn[2]);
	geometry.rotateX(turn[0]);
	geometry.rotateY(turn[1]);
	return geometry.translate(...at);
}

export function box(colour: string, size: Triple, at: Triple, radius = 0.04, turn?: Triple) {
	const limit = Math.min(...size) / 2 - 0.001;
	const segments = radius >= SOFT_RADIUS ? 3 : 1;
	const geometry = new RoundedBoxGeometry(...size, segments, Math.min(radius, limit));
	return finish(geometry, colour, { at, turn });
}

export function tube(
	colour: string,
	[top, bottom, height]: Triple,
	at: Triple,
	{ sides = 32, turn, open = false }: { sides?: number; turn?: Triple; open?: boolean } = {}
) {
	return finish(new CylinderGeometry(top, bottom, height, sides, 1, open), colour, { at, turn });
}

export function ball(colour: string, radii: Triple, at: Triple, turn?: Triple) {
	const round = Math.max(...radii) > 0.12 ? 28 : 14;
	return finish(new SphereGeometry(1, round, Math.round(round * 0.6)), colour, {
		at,
		scale: radii,
		turn
	});
}

export function cone(
	colour: string,
	radius: number,
	height: number,
	at: Triple,
	sides: number,
	turn?: Triple
) {
	return faceted(finish(new ConeGeometry(radius, height, sides), colour, { at, turn }));
}

export function ring(
	colour: string,
	radius: number,
	thickness: number,
	at: Triple,
	turn?: Triple,
	around = Math.round(20 + radius * 50),
	sides = thickness > 0.04 ? 10 : 6
) {
	return finish(new TorusGeometry(radius, thickness, sides, around), colour, {
		at,
		turn
	});
}

export function lathe(colour: string, profile: [number, number][], at: Triple, sides = 48) {
	const points = profile.map(([x, y]) => new Vector2(x, y));
	return finish(new LatheGeometry(points, sides), colour, { at });
}

export function slab(
	colour: string,
	outline: [number, number][],
	height: number,
	y: number,
	bevel: number
) {
	const shape = new Shape(outline.map(([x, z]) => new Vector2(x, -z)));
	const geometry = new ExtrudeGeometry(shape, {
		depth: height - bevel * 2,
		bevelThickness: bevel,
		bevelSize: bevel,
		bevelOffset: -bevel,
		bevelSegments: 4,
		curveSegments: 24
	});
	geometry.rotateX(-Math.PI / 2);
	return finish(geometry, colour, { at: [0, y - height + bevel, 0] }, false);
}

export function faceted(geometry: BufferGeometry): BufferGeometry {
	geometry.computeVertexNormals();
	return geometry;
}

export function join(parts: BufferGeometry[]): BufferGeometry {
	const merged = mergeGeometries(
		parts.map((part) => (part.getIndex() ? part.toNonIndexed() : part))
	);
	for (const part of parts) part.dispose();
	return merged;
}
