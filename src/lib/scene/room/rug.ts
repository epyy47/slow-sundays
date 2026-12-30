// The rug is thin, and its edge is a gentle ramp for paws and toys.
export const RUG = { z: 0.35, radius: 2.02, height: 0.03 };

const RAMP = 0.35;

export function rugHeight(x: number, z: number): number {
	const edge = RUG.radius - Math.hypot(x, z - RUG.z);
	return RUG.height * Math.min(1, Math.max(0, edge / RAMP));
}
