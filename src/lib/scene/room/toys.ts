import { obstacles, room } from '#lib/content/room.ts';
import { rollBall, type Ball, type Pusher } from '#lib/core/ball.ts';
import { gridBounds } from '#lib/core/grid.ts';

// Loose things that both the cat and the scene move.
export const YARN_RADIUS = 0.2;

const bounds = gridBounds(room);

export const yarn: Ball = { x: 0.95, z: 1.5, speedX: 0, speedZ: 0, radius: YARN_RADIUS };

export const laser = { x: 0, z: 0, on: false };

// Where the cat stands, or null while she is up on something.
export const cat: { at: Pusher | null } = { at: null };

// The name of the shape that takes the taps on the cat.
export const CAT_TARGET = 'cat-target';

export function kickYarn(x: number, z: number): void {
	yarn.speedX = x;
	yarn.speedZ = z;
}

export function rollYarn(seconds: number): boolean {
	return rollBall(yarn, seconds, bounds, obstacles, cat.at);
}
