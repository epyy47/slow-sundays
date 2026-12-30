// Loose things that both the cat and the scene move.
export const YARN_RADIUS = 0.2;

export const yarn = { x: 0.7, z: 1.1, fromX: 0.7, fromZ: 1.1, toX: 0.7, toZ: 1.1, progress: 1 };

export const laser = { x: 0, z: 0, on: false };

export function rollYarn(x: number, z: number): void {
	yarn.fromX = yarn.x;
	yarn.fromZ = yarn.z;
	yarn.toX = x;
	yarn.toZ = z;
	yarn.progress = 0;
}
