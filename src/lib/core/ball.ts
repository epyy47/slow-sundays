import type { GroundBounds, GroundPoint } from './grid.ts';

export interface Ball extends GroundPoint {
	speedX: number;
	speedZ: number;
	radius: number;
}

export interface Pusher extends GroundPoint {
	radius: number;
}

const FRICTION = 1.5;
const BOUNCE = 0.55;
const REST_SPEED = 0.06;
const MAX_STEP = 1 / 120;
const PUSH_SPEED = 1.1;

// Moves the ball out of a shape along (x, z) and turns its speed around.
function bounce(ball: Ball, x: number, z: number, depth: number): void {
	ball.x += x * depth;
	ball.z += z * depth;
	const into = ball.speedX * x + ball.speedZ * z;
	if (into >= 0) return;
	ball.speedX -= (1 + BOUNCE) * into * x;
	ball.speedZ -= (1 + BOUNCE) * into * z;
}

function hitArea(ball: Ball, area: GroundBounds): void {
	const nearX = Math.min(area.maxX, Math.max(area.minX, ball.x));
	const nearZ = Math.min(area.maxZ, Math.max(area.minZ, ball.z));
	const away = Math.hypot(ball.x - nearX, ball.z - nearZ);
	if (away >= ball.radius) return;
	if (away > 0) {
		bounce(ball, (ball.x - nearX) / away, (ball.z - nearZ) / away, ball.radius - away);
		return;
	}
	const exits = [
		{ x: -1, z: 0, depth: ball.x - area.minX },
		{ x: 1, z: 0, depth: area.maxX - ball.x },
		{ x: 0, z: -1, depth: ball.z - area.minZ },
		{ x: 0, z: 1, depth: area.maxZ - ball.z }
	].sort((a, b) => a.depth - b.depth);
	bounce(ball, exits[0].x, exits[0].z, exits[0].depth + ball.radius);
}

function hitRoom(ball: Ball, room: GroundBounds): void {
	const { radius } = ball;
	if (ball.x < room.minX + radius) bounce(ball, 1, 0, room.minX + radius - ball.x);
	if (ball.x > room.maxX - radius) bounce(ball, -1, 0, ball.x - room.maxX + radius);
	if (ball.z < room.minZ + radius) bounce(ball, 0, 1, room.minZ + radius - ball.z);
	if (ball.z > room.maxZ - radius) bounce(ball, 0, -1, ball.z - room.maxZ + radius);
}

function push(ball: Ball, by: Pusher): void {
	const away = Math.hypot(ball.x - by.x, ball.z - by.z);
	const depth = ball.radius + by.radius - away;
	if (depth <= 0 || away === 0) return;
	const x = (ball.x - by.x) / away;
	const z = (ball.z - by.z) / away;
	ball.x += x * depth;
	ball.z += z * depth;
	const along = ball.speedX * x + ball.speedZ * z;
	if (along >= PUSH_SPEED) return;
	ball.speedX += (PUSH_SPEED - along) * x;
	ball.speedZ += (PUSH_SPEED - along) * z;
}

// Rolls the ball for one frame. Returns false when it lies still.
export function rollBall(
	ball: Ball,
	seconds: number,
	room: GroundBounds,
	obstacles: readonly GroundBounds[],
	pusher: Pusher | null = null
): boolean {
	const { x, z } = ball;
	const steps = Math.max(1, Math.ceil(seconds / MAX_STEP));
	const step = seconds / steps;
	for (let index = 0; index < steps; index++) {
		if (pusher !== null) push(ball, pusher);
		ball.x += ball.speedX * step;
		ball.z += ball.speedZ * step;
		for (const area of obstacles) hitArea(ball, area);
		hitRoom(ball, room);
		const slow = Math.exp(-FRICTION * step);
		ball.speedX *= slow;
		ball.speedZ *= slow;
	}
	if (Math.hypot(ball.speedX, ball.speedZ) < REST_SPEED) {
		ball.speedX = 0;
		ball.speedZ = 0;
	}
	return ball.x !== x || ball.z !== z;
}
