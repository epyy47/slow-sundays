import type { Activity, HidingPlaceId } from '#lib/content/room.ts';
import { obstacles, room } from '#lib/content/room.ts';
import { gridBounds, tileToWorld, type GroundPoint } from '#lib/core/grid.ts';
import {
	findPath,
	freeTiles,
	isClear,
	nearestFree,
	straighten,
	tileAt,
	worldToTile
} from '#lib/core/path.ts';
import type { EyeStyle } from '../cat/geometry.ts';
import type { Mode } from '../cat/poses.ts';
import { SPOTS } from './furniture.ts';
import { places } from './hiding.ts';

export interface Spot extends GroundPoint {
	y: number;
}

// One thing the cat does after another.
export type Step =
	| { type: 'move'; to: Spot; speed: number; tucked?: boolean }
	| { type: 'jump'; to: Spot }
	| {
			type: 'stay';
			mode: Mode;
			seconds: number;
			face?: GroundPoint;
			eyes?: EyeStyle;
			eating?: boolean;
			chomping?: boolean;
			// Nose down, on the trail of something.
			sniffing?: boolean;
			// Keeps the tail in line with the body, for tight places.
			tucked?: boolean;
	  }
	| { type: 'kick' }
	// Tired after a game: she finds some space and sploots.
	| { type: 'rest' }
	// Goes to the next place in hide-and-seek.
	| { type: 'search'; first?: boolean }
	| { type: 'searched'; place: HidingPlaceId }
	// Sits with her eyes shut while the player hides.
	| { type: 'wait' }
	| { type: 'laserOff' }
	| { type: 'reward'; id: string };

interface Plan {
	steps: Step[];
	// Where the steps leave the cat.
	end: GroundPoint;
}

export const CAT_RADIUS = 0.42;
const REST_RADIUS = 0.85;
// Room for her tail, so that it does not lie on the yarn.
const YARN_GAP = 1.2;
const WALK = 1.15;
const RUN = 3;
const TROT = 2;
export const FRONT: GroundPoint = { x: 9, z: 9 };
const ON_FLOOR = 0.045;

const bounds = gridBounds(room);
const free = freeTiles(room, CAT_RADIUS, obstacles);
const roomy = freeTiles(room, REST_RADIUS, obstacles)
	.map((open, index) => (open ? tileToWorld(room, tileAt(room, index)) : null))
	.filter((point) => point !== null);

function ground({ x, z }: GroundPoint): Spot {
	return { x, y: 0, z };
}

function clear(point: GroundPoint): boolean {
	return isClear(point, CAT_RADIUS, bounds, obstacles);
}

export function nearestClear(point: GroundPoint): GroundPoint {
	return clear(point)
		? point
		: tileToWorld(room, nearestFree(room, free, worldToTile(room, point)));
}

export function walkTo(from: GroundPoint, to: GroundPoint, speed = WALK): Step[] {
	const start = nearestFree(room, free, worldToTile(room, from));
	const goal = nearestFree(room, free, worldToTile(room, to));
	const tiles = findPath(room, free, start, goal) ?? [];
	const route = tiles.slice(0, -1).map((tile) => tileToWorld(room, tile));
	const points = straighten([from, ...route, nearestClear(to)], clear);
	return points.slice(1).map((point) => ({ type: 'move', to: ground(point), speed }));
}

// --- Down to the floor, the way she came ---
function leave(at: Spot): Plan {
	const jump = (to: Spot): Step => ({ type: 'jump', to });
	if (at.y > SPOTS.towerLow.y + 0.1) {
		const end = SPOTS.towerEdge;
		return { steps: [jump(SPOTS.towerLow), jump(ground(end))], end };
	}
	if (at.y > SPOTS.sofa.y + 0.1) {
		return { steps: [jump(ground(SPOTS.towerEdge))], end: SPOTS.towerEdge };
	}
	if (at.y > ON_FLOOR && at.x < 0 && at.y > 0.3) {
		return { steps: [jump(ground(SPOTS.sofaEdge))], end: SPOTS.sofaEdge };
	}
	if (at.y > ON_FLOOR && at.x > 0) {
		return { steps: [jump(ground(SPOTS.boxEdge))], end: SPOTS.boxEdge };
	}
	if (!clear(at) && at.x < -2.6 && at.z < SPOTS.tunnelFront.z) {
		const end = at.z > 1.2 ? SPOTS.tunnelFront : SPOTS.tunnelBack;
		return { steps: [{ type: 'move', to: ground(end), speed: WALK, tucked: true }], end };
	}
	return { steps: [], end: at };
}

function after(at: Spot, next: (from: GroundPoint) => Step[]): Step[] {
	const { steps, end } = leave(at);
	return [...steps, ...next(end)];
}

export function planLaser(at: Spot, dot: GroundPoint): Step[] {
	const target = nearestClear(dot);
	return after(at, (from) => {
		const run = walkTo(from, target, RUN);
		const far = Math.hypot(target.x - from.x, target.z - from.z);
		return [
			...run.slice(0, -1),
			...pounce(run.length > 1 ? endOf(run.slice(0, -1), from) : from, target, far),
			{ type: 'laserOff' },
			{ type: 'stay', mode: 'sit', seconds: 1.6, eyes: 'open' },
			{ type: 'rest' }
		];
	});
}

function endOf(steps: Step[], from: GroundPoint): GroundPoint {
	const last = steps.at(-1);
	return last?.type === 'move' ? last.to : from;
}

// Runs most of the way, then jumps the last bit.
const POUNCE = 0.9;
function pounce(from: GroundPoint, to: GroundPoint, far: number): Step[] {
	const left = Math.hypot(to.x - from.x, to.z - from.z);
	if (far < 0.2 || left < 0.05) return [];
	if (left <= POUNCE) return [{ type: 'jump', to: ground(to) }];
	const t = 1 - POUNCE / left;
	const mid = { x: from.x + (to.x - from.x) * t, z: from.z + (to.z - from.z) * t };
	return [
		{ type: 'move', to: ground(mid), speed: RUN },
		{ type: 'jump', to: ground(to) }
	];
}

// The roomy spots that are clear of the yarn.
function restSpots(yarn: GroundPoint): GroundPoint[] {
	return roomy.filter((point) => Math.hypot(point.x - yarn.x, point.z - yarn.z) > YARN_GAP);
}

export function planIdle(at: Spot, yarn: GroundPoint, random: () => number): Step[] {
	const roll = random();
	if (roll < 0.12) return planRest(at, yarn);
	const sleepy = roll < 0.3;
	return after(at, (from) => {
		const spots = restSpots(yarn);
		const near = spots.filter((point) => Math.hypot(point.x - from.x, point.z - from.z) < 3);
		const options = near.length > 0 ? near : spots;
		return [
			...walkTo(from, options[Math.floor(random() * options.length)]),
			{
				type: 'stay',
				mode: sleepy ? 'sleep' : 'sit',
				seconds: sleepy ? 12 + random() * 8 : 4 + random() * 4,
				face: FRONT
			}
		];
	});
}

export function planRest(at: Spot, yarn: GroundPoint): Step[] {
	return after(at, (from) => {
		const away = (point: GroundPoint) => Math.hypot(point.x - from.x, point.z - from.z);
		const spot = restSpots(yarn).reduce((best, point) => (away(point) < away(best) ? point : best));
		return [
			...walkTo(from, spot),
			{ type: 'stay', mode: 'sploot', seconds: 9, face: { x: spot.x + 6, z: spot.z - 1 } }
		];
	});
}

const plans: Record<Activity, (from: GroundPoint, reward: Step[]) => Step[]> = {
	eat: (from, reward) => {
		const bowl = { x: SPOTS.bowl.faceX, z: SPOTS.bowl.faceZ };
		return [
			...walkTo(from, { x: SPOTS.bowl.x, z: 2.2 }),
			{ type: 'move', to: ground(SPOTS.bowl), speed: WALK },
			...reward,
			{ type: 'stay', mode: 'walk', seconds: 5, eating: true, face: bowl },
			{ type: 'stay', mode: 'sit', seconds: 2.5, eyes: 'happy', face: bowl }
		];
	},
	nap: (from, reward) => [
		...walkTo(from, SPOTS.sofaEdge),
		{ type: 'jump', to: SPOTS.sofa },
		...reward,
		{ type: 'stay', mode: 'sit', seconds: 1.4, face: { x: 2, z: 9 } },
		{ type: 'stay', mode: 'sleep', seconds: 14, face: { x: 2, z: 9 } }
	],
	climb: (from, reward) => [
		...walkTo(from, SPOTS.towerEdge),
		{ type: 'jump', to: SPOTS.towerLow },
		{ type: 'stay', mode: 'sit', seconds: 0.6, tucked: true, face: SPOTS.towerTop },
		{ type: 'jump', to: SPOTS.towerTop },
		...reward,
		{ type: 'stay', mode: 'sit', seconds: 10, eyes: 'happy', tucked: true, face: FRONT }
	],
	hide: (from, reward) => [
		...walkTo(from, SPOTS.boxEdge, RUN * 0.8),
		{ type: 'jump', to: SPOTS.box },
		...reward,
		{ type: 'stay', mode: 'sit', seconds: 9, tucked: true, face: FRONT }
	],
	tunnel: (from, reward) => [
		...walkTo(from, SPOTS.tunnelBack),
		{ type: 'move', to: SPOTS.tunnelRest, speed: WALK, tucked: true },
		...reward,
		{
			type: 'stay',
			mode: 'sleep',
			seconds: 6,
			eyes: 'open',
			tucked: true,
			face: { x: SPOTS.tunnelRest.x, z: 9 }
		}
	],
	chase: (_from, reward) => [
		...reward,
		{ type: 'kick' },
		{ type: 'kick' },
		{ type: 'kick' },
		{ type: 'rest' }
	]
};

export function planActivity(activity: Activity, at: Spot, reward: Step[]): Step[] {
	return after(at, (from) => plans[activity](from, reward));
}

// Off she goes, to anywhere but the place where she will hide.
export function planDash(at: Spot, random: () => number): Step[] {
	return after(at, (from) => {
		const far = roomy.filter((point) => Math.hypot(point.x - from.x, point.z - from.z) > 1.5);
		return walkTo(from, far[Math.floor(random() * far.length)], RUN);
	});
}

// Out of her hiding place, proud of herself.
export function planOut(id: HidingPlaceId, reward: Step[]): Step[] {
	const { exit, crawl } = places[id];
	const to = ground(exit);
	return [
		crawl ? { type: 'move', to, speed: RUN, tucked: true } : { type: 'jump', to },
		...reward,
		{ type: 'stay', mode: 'sit', seconds: 3.4, eyes: 'happy', face: FRONT },
		{ type: 'rest' }
	];
}

const WAITING_SPOT: GroundPoint = { x: 0.1, z: 0.6 };

export function planWait(at: Spot): Step[] {
	return after(at, (from) => [
		...walkTo(from, WAITING_SPOT, TROT),
		{ type: 'stay', mode: 'sit', seconds: 120, eyes: 'sleep', face: FRONT }
	]);
}

// One place at a time, so that a noise can change her mind.
export function planSearch(at: Spot, place: HidingPlaceId, first: boolean): Step[] {
	const { exit, inside } = places[place];
	const ready: Step[] = first
		? [
				{ type: 'stay', mode: 'sit', seconds: 1.8, eyes: 'sleep' },
				{ type: 'stay', mode: 'sit', seconds: 0.5, eyes: 'open' }
			]
		: [];
	return [
		...ready,
		...after(at, (from) => [
			...walkTo(from, exit, TROT),
			{ type: 'stay', mode: 'walk', seconds: 1.5, sniffing: true, face: inside },
			{ type: 'searched', place },
			{ type: 'stay', mode: 'sit', seconds: 0.9, eyes: 'open', face: FRONT },
			{ type: 'search' }
		])
	];
}

// Chases the dot, then goes back to the search.
export function planDistraction(at: Spot, dot: GroundPoint): Step[] {
	const chase = planLaser(at, dot).filter((step) => step.type !== 'rest');
	return [...chase, { type: 'search' }];
}

export function planCaught(reward: Step[]): Step[] {
	return [
		{ type: 'stay', mode: 'sit', seconds: 0.4, eyes: 'happy', face: FRONT },
		...reward,
		{ type: 'stay', mode: 'sit', seconds: 4, eyes: 'happy', face: FRONT },
		{ type: 'rest' }
	];
}

// Up to the ball, stopping one paw away from it.
export function planToYarn(from: GroundPoint, ball: GroundPoint, gap: number): Step[] {
	const away = Math.hypot(from.x - ball.x, from.z - ball.z) || 1;
	const beside = {
		x: ball.x + ((from.x - ball.x) / away) * gap,
		z: ball.z + ((from.z - ball.z) / away) * gap
	};
	return walkTo(from, beside, RUN);
}
