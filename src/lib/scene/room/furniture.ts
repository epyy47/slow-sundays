import type { BufferGeometry } from 'three';
import { ball, box, cone, join, lathe, ring, slab, tube, type Triple } from './shapes.ts';

// Builds the living room from simple rounded shapes. Units match the scene: the floor is 8 by 8.

const WOOD = '#b5673a';
const WOOD_DARK = '#8f4a2a';
const WOOD_LIGHT = '#d9935a';
const PLANKS = ['#e2ab6c', '#dca363', '#e7b378', '#d99d5e'];
const CREAM = '#fff0d6';
const PLASTER = '#fbe7c6';
const PANEL = '#8fcfc0';
const RED = '#e8483b';
const RED_DARK = '#c93a30';
const BLUE = '#3f9fe0';
const BLUE_DARK = '#2f86c6';
const YELLOW = '#fbc531';
const GREEN = '#4fae45';
const GREEN_LIGHT = '#7cc94a';
const TEAL = '#35b8ae';
const STONE = '#a7abb0';
const ROPE = '#ecc98d';
const CARD = '#d9a066';
const CARD_DARK = '#b98149';

const HALF = 4;
const WALL = 3;

export const ROOM_HALF = HALF;

// --- Where the cat goes ---
export const SPOTS = {
	bowl: { x: -0.8, z: 2.78, faceX: -0.8, faceZ: 3.55 },
	sofaEdge: { x: -0.6, z: -1.95 },
	sofa: { x: -0.6, y: 0.68, z: -2.98 },
	towerEdge: { x: 1.05, z: -1.4 },
	towerLow: { x: 2.05, y: 1.33, z: -2.55 },
	towerTop: { x: 3.22, y: 2.36, z: -3.22 },
	boxEdge: { x: 1.48, z: 1 },
	box: { x: 3, y: 0.06, z: 1 },
	tunnelBack: { x: -3.2, z: -0.5 },
	tunnelRest: { x: -3.2, y: 0.05, z: 2.1 },
	tunnelFront: { x: -3.2, z: 3.35 }
} as const;

// --- Shell ---
const CORNER = 1;

function outline(edge: number, corner: number): [number, number][] {
	return [
		[-edge, -edge],
		[edge - corner, -edge],
		[edge, -edge + corner],
		[edge, edge - corner],
		[edge - corner, edge],
		[-edge + corner, edge],
		[-edge, edge - corner]
	];
}

// The flat shadow that the whole room drops on the background.
export function buildFloorShadow(): BufferGeometry {
	return slab('#ffffff', outline(HALF + 0.5, CORNER), 0.02, 0, 0.005);
}

export function buildShell(): BufferGeometry {
	const parts = [
		slab('#a8653a', outline(HALF + 0.5, CORNER), 0.62, -0.26, 0.09),
		slab('#ffe3a8', outline(HALF + 0.5, CORNER), 0.26, -0.02, 0.08)
	];

	// Floor boards
	const width = 0.5;
	for (let row = 0; row < 16; row++) {
		const z = -HALF + width / 2 + row * width;
		const inset = Math.max(0, z + width / 2 - (HALF - 0.62));
		let x = -HALF;
		let index = row * 5;
		const end = HALF - inset;
		const offset = [2.4, 1.3, 3.1, 1.9][row % 4];
		while (x < end - 0.01) {
			const length = Math.min(x === -HALF ? offset : 2.7, end - x);
			parts.push(
				box(
					PLANKS[(index * 7 + row) % 4],
					[length - 0.016, 0.1, width - 0.016],
					[x + length / 2, -0.05, z],
					0.014
				)
			);
			x += length;
			index++;
		}
	}

	// Walls, with an opening for the window on the left
	const thick = 0.24;
	const back = -HALF - thick / 2;
	const [low, high, from, to] = [1.05, 2.55, -1.15, 1.55];
	parts.push(
		box(PLASTER, [HALF * 2 + thick, WALL, thick], [-thick / 2, WALL / 2, back], 0.02),
		box(PLASTER, [thick, low, HALF * 2], [back, low / 2, 0], 0.02),
		box(PLASTER, [thick, WALL - high, HALF * 2], [back, (WALL + high) / 2, 0], 0.02),
		box(PLASTER, [thick, WALL, from + HALF], [back, WALL / 2, (from - HALF) / 2], 0.02),
		box(PLASTER, [thick, WALL, HALF - to], [back, WALL / 2, (to + HALF) / 2], 0.02)
	);

	// Lower panels, rails and beams
	const trim = 0.06;
	parts.push(
		box(PANEL, [HALF * 2, 0.86, trim], [0, 0.43, -HALF + trim / 2], 0.01),
		box(PANEL, [trim, 0.86, HALF * 2], [-HALF + trim / 2, 0.43, 0], 0.01),
		box(CREAM, [HALF * 2, 0.09, 0.12], [0, 0.89, -HALF + 0.06], 0.03),
		box(CREAM, [0.12, 0.09, HALF * 2], [-HALF + 0.06, 0.89, 0], 0.03),
		box(CREAM, [HALF * 2, 0.16, 0.12], [0, 0.08, -HALF + 0.06], 0.03),
		box(CREAM, [0.12, 0.16, HALF * 2], [-HALF + 0.06, 0.08, 0], 0.03),
		box(WOOD, [HALF * 2 + 0.62, 0.22, 0.42], [-0.1, WALL + 0.06, back], 0.05),
		box(WOOD, [0.42, 0.22, HALF * 2 + 0.32], [back, WALL + 0.06, 0.06], 0.05),
		box(WOOD, [0.34, WALL, 0.34], [HALF + 0.02, WALL / 2, back], 0.05),
		box(WOOD, [0.34, WALL, 0.34], [back, WALL / 2, HALF + 0.02], 0.05),
		box(WOOD_DARK, [0.4, 0.16, 0.4], [HALF + 0.02, 0.08, back], 0.04),
		box(WOOD_DARK, [0.4, 0.16, 0.4], [back, 0.08, HALF + 0.02], 0.04)
	);
	for (let step = -7; step < 8; step++) {
		const at = step * 0.5 + 0.25;
		if (at > HALF) continue;
		parts.push(
			box('#7fc2b3', [0.025, 0.7, 0.02], [at, 0.5, -HALF + trim + 0.004], 0.008),
			box('#7fc2b3', [0.02, 0.7, 0.025], [-HALF + trim + 0.004, 0.5, at], 0.008)
		);
	}

	// Window
	const middle = (from + to) / 2;
	const span = to - from;
	const tall = high - low;
	const x = -HALF + 0.02;
	parts.push(
		box(CREAM, [0.2, 0.13, span + 0.22], [x, high, middle], 0.04),
		box(CREAM, [0.2, tall, 0.13], [x, (low + high) / 2, from], 0.04),
		box(CREAM, [0.2, tall, 0.13], [x, (low + high) / 2, to], 0.04),
		box(CREAM, [0.12, tall, 0.08], [x, (low + high) / 2, middle], 0.03),
		box(CREAM, [0.12, 0.07, span], [x, low + tall * 0.62, middle], 0.03),
		box(WOOD, [0.42, 0.1, span + 0.4], [x + 0.1, low - 0.02, middle], 0.04)
	);

	// Curtains, gathered into soft folds
	parts.push(
		tube(WOOD_DARK, [0.035, 0.035, span + 1.5], [x + 0.2, high + 0.2, middle], {
			turn: [Math.PI / 2, 0, 0]
		}),
		ball(YELLOW, [0.075, 0.075, 0.075], [x + 0.2, high + 0.2, middle - span / 2 - 0.77]),
		ball(YELLOW, [0.075, 0.075, 0.075], [x + 0.2, high + 0.2, middle + span / 2 + 0.77])
	);
	for (const side of [-1, 1]) {
		for (let fold = 0; fold < 5; fold++) {
			const z = middle + side * (span / 2 + 0.04 + fold * 0.13);
			parts.push(
				box(fold % 2 ? RED_DARK : RED, [0.13, 1.72, 0.15], [x + 0.2, high - 0.68, z], 0.06),
				box(fold % 2 ? CREAM : '#ffe2b0', [0.135, 0.12, 0.155], [x + 0.2, high - 1.42, z], 0.05)
			);
		}
	}
	return join(parts);
}

// --- Sofa ---
export function buildSofa(): BufferGeometry {
	const parts = [
		box(BLUE_DARK, [3.1, 0.34, 1.34], [-0.6, 0.34, -3.2], 0.12),
		box(BLUE, [3.2, 1.2, 0.42], [-0.6, 0.82, -3.68], 0.18),
		box(BLUE, [0.42, 0.78, 1.4], [-2.1, 0.56, -3.18], 0.18),
		box(BLUE, [0.42, 0.78, 1.4], [0.9, 0.56, -3.18], 0.18),
		box('#58b2ec', [1.28, 0.24, 1.12], [-1.25, 0.56, -3.04], 0.1),
		box('#58b2ec', [1.28, 0.24, 1.12], [0.05, 0.56, -3.04], 0.1),
		box('#4aa8e6', [1.24, 0.62, 0.24], [-1.25, 0.98, -3.56], 0.11, [-0.14, 0, 0]),
		box('#4aa8e6', [1.24, 0.62, 0.24], [0.05, 0.98, -3.56], 0.11, [-0.14, 0, 0]),
		box(YELLOW, [0.52, 0.52, 0.2], [-1.62, 0.93, -3.3], 0.09, [-0.26, 0.24, 0.1]),
		box(RED, [0.5, 0.5, 0.2], [0.45, 0.92, -3.3], 0.09, [-0.28, -0.22, -0.12])
	];
	for (const x of [-2, 0.8])
		for (const z of [-3.68, -2.82])
			parts.push(tube(WOOD_DARK, [0.07, 0.05, 0.2], [x, 0.1, z], { sides: 20 }));
	// Striped throw over the arm, like the market awning
	for (let stripe = 0; stripe < 5; stripe++) {
		const z = -3.42 + stripe * 0.15;
		const colour = stripe % 2 ? CREAM : YELLOW;
		parts.push(
			box(colour, [0.48, 0.05, 0.152], [0.9, 0.965, z], 0.02),
			box(colour, [0.05, 0.5, 0.152], [1.135, 0.73, z], 0.02)
		);
	}
	return join(parts);
}

// --- Cat tower ---
export function buildTower(): BufferGeometry {
	const parts = [
		box(WOOD_LIGHT, [2, 0.14, 2], [2.85, 0.07, -2.85], 0.05),
		box(TEAL, [1.86, 0.06, 1.86], [2.85, 0.15, -2.85], 0.03)
	];
	const post = (x: number, z: number, low: number, high: number) => {
		parts.push(tube(WOOD, [0.1, 0.1, high - low], [x, (low + high) / 2, z], { sides: 24 }));
		for (let y = low + 0.05; y < high - 0.02; y += 0.062) {
			parts.push(ring(ROPE, 0.112, 0.034, [x, y, z], [Math.PI / 2, 0, 0], 16, 5));
		}
	};
	// Little house with a red roof
	const [hx, hz] = [3.12, -3.12];
	parts.push(
		box(CREAM, [1.1, 0.86, 1.1], [hx, 0.6, hz], 0.05),
		cone(RED, 0.98, 0.52, [hx, 1.29, hz], 4, [0, Math.PI / 4, 0]),
		box(RED_DARK, [1.32, 0.09, 1.32], [hx, 1.05, hz], 0.03),
		tube('#5a3423', [0.31, 0.31, 0.05], [hx, 0.56, hz + 0.54], { turn: [Math.PI / 2, 0, 0] }),
		ring(WOOD, 0.32, 0.05, [hx, 0.56, hz + 0.56]),
		tube('#5a3423', [0.18, 0.18, 0.05], [hx - 0.54, 0.66, hz], { turn: [0, 0, Math.PI / 2] }),
		ring(WOOD, 0.19, 0.04, [hx - 0.56, 0.66, hz], [0, Math.PI / 2, 0])
	);
	for (const x of [-1, 1])
		for (const z of [-1, 1])
			parts.push(box(WOOD, [0.13, 0.88, 0.13], [hx + x * 0.52, 0.6, hz + z * 0.52], 0.03));
	post(2.05, -2.55, 0.16, 1.2);
	post(3.72, -3.72, 0.16, 2.2);
	post(2.75, -3.72, 0.16, 2.2);
	post(3.72, -2.75, 0.16, 2.2);
	parts.push(
		box(WOOD, [1.02, 0.09, 1.02], [2.05, 1.22, -2.55], 0.04),
		box(YELLOW, [0.94, 0.07, 0.94], [2.05, 1.29, -2.55], 0.035),
		box(WOOD, [1.3, 0.1, 1.3], [3.22, 2.23, -3.22], 0.04),
		box(BLUE, [1.18, 0.08, 1.18], [3.22, 2.31, -3.22], 0.04)
	);
	// Dangling toy
	parts.push(
		tube(CREAM, [0.012, 0.012, 0.42], [2.05, 0.98, -1.99], { sides: 8 }),
		ball(RED, [0.085, 0.085, 0.085], [2.05, 0.74, -1.99])
	);
	return join(parts);
}

// --- Cardboard box ---
// Shut, it hides a cat.
export function buildCarton(shut = false): BufferGeometry {
	const [x, z] = [SPOTS.box.x, SPOTS.box.z];
	const [size, tall, thin] = [1.5, 0.62, 0.05];
	const half = size / 2;
	const flaps = shut
		? [
				box('#e6b27a', [size, thin, half - 0.01], [x, tall + 0.02, z - half / 2], 0.015),
				box('#e6b27a', [size, thin, half - 0.01], [x, tall + 0.02, z + half / 2], 0.015),
				box(CREAM, [size + 0.01, 0.012, 0.16], [x, tall + 0.045, z], 0.005)
			]
		: [
				box('#e6b27a', [size, thin, 0.46], [x, tall + 0.1, z - half - 0.19], 0.015, [0.5, 0, 0]),
				box('#e6b27a', [size, thin, 0.46], [x, tall - 0.1, z + half + 0.18], 0.015, [0.62, 0, 0]),
				box('#e6b27a', [0.46, thin, size], [x + half + 0.19, tall + 0.08, z], 0.015, [0, 0, 0.45]),
				box('#e6b27a', [0.46, thin, size], [x - half - 0.16, tall - 0.13, z], 0.015, [0, 0, 0.75])
			];
	return join([
		...flaps,
		box(CARD_DARK, [size, thin, size], [x, 0.03, z], 0.01),
		box(CARD, [size, tall, thin], [x, tall / 2, z - half], 0.015),
		box(CARD, [size, tall, thin], [x, tall / 2, z + half], 0.015),
		box(CARD, [thin, tall, size], [x - half, tall / 2, z], 0.015),
		box(CARD, [thin, tall, size], [x + half, tall / 2, z], 0.015),
		ball(RED, [0.1, 0.012, 0.085], [x - 0.02, 0.33, z + half + 0.028], [Math.PI / 2, 0, 0]),
		...[-0.13, -0.045, 0.045, 0.13].map((toe, index) =>
			ball(
				RED,
				[0.036, 0.012, 0.045],
				[x - 0.02 + toe, index % 3 ? 0.485 : 0.44, z + half + 0.028],
				[Math.PI / 2, 0, 0]
			)
		)
	]);
}

// --- Tunnel ---
export function buildTunnel(): { cloth: BufferGeometry; trim: BufferGeometry } {
	const x = SPOTS.tunnelBack.x;
	const [from, to] = [0.35, 2.65];
	const bands = 6;
	const length = (to - from) / bands;
	const radius = 0.76;
	const turn: Triple = [Math.PI / 2, 0, 0];
	const cloth: BufferGeometry[] = [];
	const trim: BufferGeometry[] = [];
	for (let band = 0; band < bands; band++) {
		cloth.push(
			tube(
				band % 2 ? CREAM : YELLOW,
				[radius, radius, length],
				[x, radius, from + (band + 0.5) * length],
				{
					turn,
					open: true,
					sides: 56
				}
			)
		);
	}
	for (let edge = 0; edge <= bands; edge++) {
		const end = edge === 0 || edge === bands;
		trim.push(
			ring(end ? RED : '#efb62a', radius, end ? 0.06 : 0.026, [x, radius, from + edge * length])
		);
	}
	return { cloth: join(cloth), trim: join(trim) };
}

// --- Food corner ---
export function buildBowls(): BufferGeometry {
	const [x, z] = [SPOTS.bowl.faceX, SPOTS.bowl.faceZ];
	const bowl = (colour: string, at: number) =>
		lathe(
			colour,
			[
				[0, 0.02],
				[0.29, 0.02],
				[0.25, 0.2],
				[0.215, 0.215],
				[0.19, 0.19],
				[0.17, 0.09],
				[0, 0.08]
			],
			[at, 0.03, z]
		);
	const parts = [
		box(TEAL, [1.62, 0.04, 0.82], [x + 0.36, 0.02, z], 0.02),
		box('#ffe9bd', [1.46, 0.045, 0.66], [x + 0.36, 0.021, z], 0.02),
		bowl(RED, x),
		bowl(BLUE, x + 0.72),
		tube('#8fe0f0', [0.19, 0.18, 0.02], [x + 0.72, 0.19, z])
	];
	for (let piece = 0; piece < 22; piece++) {
		const turn = piece * 2.4;
		const reach = 0.036 * Math.sqrt(piece);
		parts.push(
			ball(
				piece % 3 ? '#b8763a' : '#cf9150',
				[0.045, 0.034, 0.045],
				[x + Math.cos(turn) * reach, 0.225 - reach * 0.18, z + Math.sin(turn) * reach]
			)
		);
	}
	return join(parts);
}

// --- Tall plant in the corner ---
export function buildTree(): BufferGeometry {
	const [x, z] = [-3.3, -3.3];
	return join([
		tube(RED, [0.4, 0.3, 0.5], [x, 0.25, z]),
		ring(RED_DARK, 0.4, 0.05, [x, 0.5, z], [Math.PI / 2, 0, 0]),
		tube('#6b3f27', [0.37, 0.37, 0.03], [x, 0.49, z]),
		tube(WOOD_DARK, [0.05, 0.07, 0.5], [x, 0.7, z], { sides: 12 }),
		cone('#2f8f4a', 0.66, 0.78, [x, 1.2, z], 8),
		cone(GREEN, 0.54, 0.7, [x, 1.62, z], 8, [0, 0.4, 0]),
		cone(GREEN_LIGHT, 0.4, 0.64, [x, 2.05, z], 8)
	]);
}

// --- Rug, shelf and pictures ---
export function buildDecor(): BufferGeometry {
	const octagon = (radius: number): [number, number][] =>
		Array.from({ length: 8 }, (_, index) => {
			const turn = ((index + 0.5) / 8) * Math.PI * 2;
			return [Math.cos(turn) * radius, Math.sin(turn) * radius + 0.35];
		});
	const parts = [
		slab(CREAM, octagon(2.02), 0.03, 0.01, 0.008),
		slab(TEAL, octagon(1.86), 0.03, 0.015, 0.008),
		slab('#5bcabd', octagon(1.42), 0.03, 0.02, 0.008),
		slab(CREAM, octagon(1.02), 0.03, 0.025, 0.008),
		slab('#ffd9a0', octagon(0.92), 0.03, 0.03, 0.008)
	];

	// Bookcase under the shelf light
	const shelf = -2.05;
	parts.push(
		box(WOOD, [0.5, 1.5, 0.09], [-3.68, 0.75, shelf - 0.66], 0.03),
		box(WOOD, [0.5, 1.5, 0.09], [-3.68, 0.75, shelf + 0.66], 0.03),
		box(WOOD_DARK, [0.08, 1.4, 1.3], [-3.88, 0.75, shelf], 0.02)
	);
	for (const y of [0.08, 0.56, 1.04, 1.5]) {
		parts.push(box(WOOD_LIGHT, [0.52, 0.08, 1.4], [-3.67, y, shelf], 0.025));
	}
	const spines = [RED, YELLOW, BLUE, CREAM, TEAL, GREEN, '#f98a93'];
	for (const [level, y] of [0.12, 0.6, 1.08].entries()) {
		let z = shelf - 0.56;
		for (let book = 0; book < 8 - level; book++) {
			const thick = 0.08 + ((book * 5 + level * 3) % 4) * 0.014;
			const tall = 0.27 + ((book * 7 + level) % 4) * 0.028;
			parts.push(
				box(spines[(book * 3 + level * 2) % 7], [0.3, tall, thick], [-3.62, y + tall / 2, z], 0.015)
			);
			z += thick + 0.012;
		}
	}
	parts.push(
		tube(YELLOW, [0.15, 0.11, 0.2], [-3.66, 1.64, shelf + 0.36]),
		...[0, 1, 2, 3, 4, 5].map((leaf) =>
			ball(
				leaf % 2 ? GREEN : GREEN_LIGHT,
				[0.05, 0.2, 0.09],
				[-3.66 + Math.cos(leaf * 1.05) * 0.1, 1.87, shelf + 0.36 + Math.sin(leaf * 1.05) * 0.1],
				[Math.sin(leaf * 1.05) * 0.5, 0, -Math.cos(leaf * 1.05) * 0.5]
			)
		),
		ball(BLUE, [0.15, 0.15, 0.15], [-3.66, 1.69, shelf - 0.32])
	);

	// Pictures over the sofa
	const picture = (x: number, y: number, wide: number, tall: number, back: string) => {
		parts.push(
			box(WOOD, [wide, tall, 0.07], [x, y, -HALF + 0.05], 0.02),
			box(back, [wide - 0.13, tall - 0.13, 0.03], [x, y, -HALF + 0.085], 0.008)
		);
	};
	const flat: Triple = [Math.PI / 2, 0, 0];
	const front = -HALF + 0.105;
	picture(-1.35, 2.08, 0.9, 0.9, '#fff6e2');
	parts.push(
		ball(RED, [0.17, 0.012, 0.13], [-1.35, 1.98, front], flat),
		...[-0.2, -0.07, 0.07, 0.2].map((x, index) =>
			ball(RED, [0.052, 0.012, 0.072], [-1.35 + x, index % 3 ? 2.24 : 2.16, front], flat)
		)
	);
	picture(-0.15, 2.18, 0.72, 0.72, '#9fe0f2');
	parts.push(
		ball(GREEN, [0.26, 0.012, 0.13], [-0.15, 1.99, front], flat),
		ball(YELLOW, [0.075, 0.012, 0.075], [-0.02, 2.33, front], flat)
	);

	// Coffee crate used as a side table
	parts.push(
		box(WOOD_LIGHT, [0.55, 0.5, 0.55], [1.55, 0.25, -3.6], 0.04),
		tube(STONE, [0.09, 0.13, 0.08], [1.55, 0.54, -3.6]),
		tube(WOOD_DARK, [0.025, 0.025, 0.4], [1.55, 0.74, -3.6], { sides: 12 }),
		tube('#fff3c9', [0.16, 0.27, 0.32], [1.55, 1.05, -3.6])
	);
	return join(parts);
}

// --- Yarn ball ---
export function buildYarn(radius: number): BufferGeometry {
	const parts = [ball(BLUE, [radius * 0.96, radius * 0.96, radius * 0.96], [0, 0, 0])];
	const shades = ['#58b2ec', BLUE_DARK, '#7cc6f4'];
	for (let band = 0; band < 15; band++) {
		const group = Math.floor(band / 5);
		const offset = ((band % 5) - 2) * radius * 0.2;
		const across = Math.sqrt(radius ** 2 - offset ** 2);
		const thread = ring(shades[group], across * 0.985, radius * 0.085, [0, 0, offset]);
		thread.rotateY(group * 1.15 + 0.3).rotateX(group * 1.3);
		parts.push(thread);
	}
	return join(parts);
}
