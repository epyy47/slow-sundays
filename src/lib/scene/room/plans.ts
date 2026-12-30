import type { Activity } from '#lib/content/room.ts';
import { blockedAreas, room } from '#lib/content/room.ts';
import { tileToWorld, type GroundPoint } from '#lib/core/grid.ts';
import { findPath, freeTiles, nearestFree, worldToTile } from '#lib/core/path.ts';
import type { EyeStyle } from '../cat/geometry.ts';
import type { Mode } from '../cat/poses.ts';
import { SPOTS } from './furniture.ts';

export interface Spot extends GroundPoint {
	y: number;
}

// One thing the cat does after another.
export type Step =
	| { type: 'move'; to: Spot; speed: number }
	| { type: 'jump'; to: Spot }
	| {
			type: 'stay';
			mode: Mode;
			seconds: number;
			face?: GroundPoint;
			eyes?: EyeStyle;
			eating?: boolean;
	  }
	| { type: 'kick' }
	| { type: 'laserOff' }
	| { type: 'reward'; id: string };

const WALK = 1.15;
const RUN = 3;
const FRONT: GroundPoint = { x: 9, z: 9 };

const free = freeTiles(room, blockedAreas);

function ground(point: GroundPoint): Spot {
	return { x: point.x, y: 0, z: point.z };
}

function randomFree(random: () => number, centre?: GroundPoint, reach = Infinity): GroundPoint {
	const options = free
		.map((open, index) => ({ open, index }))
		.filter(({ open }) => open)
		.map(({ index }) =>
			tileToWorld(room, { column: index % room.columns, row: Math.floor(index / room.columns) })
		)
		.filter(
			(point) =>
				Math.max(Math.abs(point.x), Math.abs(point.z)) < 3.4 &&
				(centre === undefined || Math.hypot(point.x - centre.x, point.z - centre.z) < reach)
		);
	return options[Math.floor(random() * options.length)];
}

export function walkTo(from: GroundPoint, to: GroundPoint, speed = WALK): Step[] {
	const start = nearestFree(room, free, worldToTile(room, from));
	const goal = nearestFree(room, free, worldToTile(room, to));
	const tiles = findPath(room, free, start, goal) ?? [];
	return tiles.map((tile) => ({ type: 'move', to: ground(tileToWorld(room, tile)), speed }));
}

export function planLaser(from: GroundPoint, dot: GroundPoint): Step[] {
	return [
		...walkTo(from, dot, RUN),
		{ type: 'jump', to: ground(nearestPoint(dot)) },
		{ type: 'laserOff' },
		{ type: 'stay', mode: 'sit', seconds: 1.6, eyes: 'open' }
	];
}

function nearestPoint(point: GroundPoint): GroundPoint {
	return tileToWorld(room, nearestFree(room, free, worldToTile(room, point)));
}

export function yarnTarget(random: () => number): GroundPoint {
	return randomFree(random, { x: 0, z: 0.9 }, 2.4);
}

export function planIdle(from: GroundPoint, random: () => number): Step[] {
	const sleepy = random() < 0.25;
	return [
		...walkTo(from, randomFree(random, from, 3.2)),
		{
			type: 'stay',
			mode: sleepy ? 'sleep' : 'sit',
			seconds: sleepy ? 12 + random() * 8 : 4 + random() * 4,
			face: FRONT
		}
	];
}

const plans: Record<Activity, (from: GroundPoint, reward: Step[]) => Step[]> = {
	eat: (from, reward) => [
		...walkTo(from, SPOTS.bowl),
		...reward,
		{
			type: 'stay',
			mode: 'walk',
			seconds: 5,
			eating: true,
			face: { x: SPOTS.bowl.faceX, z: SPOTS.bowl.faceZ }
		},
		{ type: 'stay', mode: 'sit', seconds: 2.5, face: FRONT }
	],
	nap: (from, reward) => {
		const edge = { x: SPOTS.sofa.x, z: -2.2 };
		return [
			...walkTo(from, edge),
			{ type: 'jump', to: SPOTS.sofa },
			...reward,
			{ type: 'stay', mode: 'sit', seconds: 1.4, face: FRONT },
			{ type: 'stay', mode: 'sleep', seconds: 14, face: FRONT },
			{ type: 'jump', to: ground(nearestPoint(edge)) }
		];
	},
	climb: (from, reward) => {
		const edge = { x: 1.2, z: -2 };
		return [
			...walkTo(from, edge),
			{ type: 'jump', to: SPOTS.towerLow },
			{ type: 'stay', mode: 'sit', seconds: 0.5, eyes: 'open' },
			{ type: 'jump', to: SPOTS.towerTop },
			...reward,
			{ type: 'stay', mode: 'sit', seconds: 10, face: FRONT },
			{ type: 'jump', to: SPOTS.towerLow },
			{ type: 'jump', to: ground(nearestPoint(edge)) }
		];
	},
	hide: (from, reward) => {
		const edge = { x: 1.6, z: 1 };
		return [
			...walkTo(from, edge, RUN * 0.8),
			{ type: 'jump', to: SPOTS.box },
			...reward,
			{ type: 'stay', mode: 'sit', seconds: 9, face: FRONT, eyes: 'open' },
			{ type: 'jump', to: ground(nearestPoint(edge)) }
		];
	},
	tunnel: (from, reward) => [
		...walkTo(from, SPOTS.tunnelBack),
		{ type: 'move', to: ground(SPOTS.tunnelBack), speed: WALK },
		{ type: 'move', to: { x: SPOTS.tunnelBack.x, y: 0.03, z: 2.2 }, speed: WALK },
		...reward,
		{ type: 'stay', mode: 'sleep', seconds: 6, eyes: 'open', face: { x: 0, z: 9 } },
		{ type: 'move', to: ground(SPOTS.tunnelFront), speed: RUN }
	],
	chase: (_from, reward) => [...reward, { type: 'kick' }, { type: 'kick' }, { type: 'kick' }]
};

export function planActivity(activity: Activity, from: GroundPoint, reward: Step[]): Step[] {
	return plans[activity](from, reward);
}

export function planToYarn(from: GroundPoint, ball: GroundPoint): Step[] {
	return walkTo(from, ball, RUN);
}
