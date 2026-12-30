import type { HidingPlaceId } from '#lib/content/room.ts';
import type { SoundId } from '#lib/content/sounds.ts';
import type { GroundPoint } from '#lib/core/grid.ts';
import type { Triple } from './shapes.ts';

// Where Sundae hides, how she gives herself away, and how she comes out.

export interface Peep {
	at: Triple;
	turn: Triple;
}

export interface HidingPlace {
	inside: GroundPoint & { y: number };
	exit: GroundPoint;
	// Walks out instead of jumping.
	crawl?: boolean;
	// What it sounds like when something moves in there.
	sound: SoundId;
	// The tail, or the player's hand, slides out from here along its own length.
	tail: Peep;
	// Two eyes that open in the dark. They come before the tail. A place without a dark hole of its
	// own gets one.
	eyes?: Peep & { dark?: boolean };
}

const HALF_TURN = Math.PI;

export const places: Record<HidingPlaceId, HidingPlace> = {
	box: {
		inside: { x: 3, y: 0.06, z: 1 },
		exit: { x: 1.48, z: 1 },
		sound: 'card',
		tail: { at: [3.2, 0.6, 1], turn: [Math.PI / 2, 0, 0] }
	},
	tunnel: {
		inside: { x: -3.2, y: 0.05, z: 2.1 },
		exit: { x: -3.2, z: 3.35 },
		sound: 'cloth',
		crawl: true,
		tail: { at: [-3.05, 0.2, 2.35], turn: [0, HALF_TURN, 0] }
	},
	tower: {
		inside: { x: 3.12, y: 0.36, z: -2.5 },
		exit: { x: 2.9, z: -1.35 },
		sound: 'wood',
		tail: { at: [3.02, 0.36, -2.6], turn: [0, HALF_TURN - 0.2, 0] },
		eyes: { at: [3.12, 0.58, -2.53], turn: [0, 0, 0] }
	},
	sofa: {
		inside: { x: -0.6, y: 0, z: -2.5 },
		exit: { x: -0.6, z: -1.8 },
		sound: 'cloth',
		crawl: true,
		tail: { at: [-0.3, 0.1, -2.6], turn: [0, HALF_TURN, 0] }
	},
	tree: {
		inside: { x: -2.9, y: 1.05, z: -2.9 },
		exit: { x: -1.85, z: -1.85 },
		sound: 'leaves',
		tail: { at: [-3.1, 0.95, -2.85], turn: [-0.5, HALF_TURN + 0.5, 0] },
		eyes: { at: [-2.95, 1.12, -2.95], turn: [-0.7, Math.PI / 4, 0], dark: true }
	}
};

// --- Shaking ---
export const PIVOTS: Record<string, Triple> = {
	sofa: [-0.6, 0, -3.2],
	tower: [2.85, 0, -2.85],
	box: [3, 0, 1],
	bowl: [-0.44, 0, 3.55],
	tunnel: [-3.2, 0, 1.5],
	tree: [-3.3, 0, -3.3]
};

const SHAKE_SECONDS = 0.7;
const SHAKE_SPEED = 26;
const SHAKE_TILT: Record<string, number> = { sofa: 0.02, tower: 0.025, tree: 0.09 };
const DEFAULT_TILT = 0.05;

const shakes = new Map<string, number>();

export function shake(id: string): void {
	if (id in PIVOTS) shakes.set(id, SHAKE_SECONDS);
}

export function isShaking(): boolean {
	return shakes.size > 0;
}

// A piece that came to rest stays in the list for one more step, so that it can be put straight.
export function stepShakes(delta: number): void {
	for (const [id, left] of shakes) {
		if (left <= 0) shakes.delete(id);
		else shakes.set(id, Math.max(0, left - delta));
	}
}

export function tiltOf(id: string): number {
	const left = shakes.get(id) ?? 0;
	const fade = left / SHAKE_SECONDS;
	return Math.sin((SHAKE_SECONDS - left) * SHAKE_SPEED) * fade * (SHAKE_TILT[id] ?? DEFAULT_TILT);
}

// --- What the room shows ---
export const room = { boxShut: false };

export const PEEK_SECONDS = 2.6;

// --- The player's hand ---
// It pops up first, then ducks until only the fingertips show.
export const POP_SECONDS = 0.7;

export const glove: { place: HidingPlaceId | null; popLeft: number; wiggleLeft: number } = {
	place: null,
	popLeft: 0,
	wiggleLeft: 0
};

export function tuckGlove(place: HidingPlaceId): void {
	glove.place = place;
	glove.popLeft = POP_SECONDS;
	glove.wiggleLeft = 0;
}

export function wiggleGlove(): void {
	glove.wiggleLeft = 1;
}

export const peek: { place: HidingPlaceId | null; left: number; share: number } = {
	place: null,
	left: 0,
	share: 0
};

export function showPeek(place: HidingPlaceId, share: number): void {
	peek.left = PEEK_SECONDS;
	peek.share = share;
	peek.place = place;
}
