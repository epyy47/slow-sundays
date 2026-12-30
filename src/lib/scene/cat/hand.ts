import { type BufferGeometry, Matrix4, Mesh, type Material, Quaternion, Vector3 } from 'three';
import { ball, join, tube } from '../room/shapes.ts';

// The player's hand: a soft glove. The fingertips are at the origin and the cuff is towards +z.
// All sizes are in the space of the cat's head.
const GLOVE = '#fff3dc';
const CUFF = '#ee5a4a';
const STROKE_SPEED = 9;
const GROW_SECONDS = 0.16;
export const HAND_SIZE = 1.5;

interface Place {
	at: Vector3;
	turn: Quaternion;
}

type Triple = [number, number, number];

// Turns the hand so that the cuff points along one direction and the back of the hand along another.
function placeAt(at: Triple, cuff: Triple, back: Triple): Place {
	const z = new Vector3(...cuff).normalize();
	const x = new Vector3(...back).cross(z).normalize();
	const y = z.clone().cross(x);
	return {
		at: new Vector3(...at),
		turn: new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z))
	};
}

const ON_HEAD = placeAt([0, 0.165, 0.105], [0.25, 0.62, -0.75], [0, 1, 0.3]);
const AT_MOUTH = placeAt([-0.004, -0.06, 0.198], [0.88, -0.22, 0.36], [0, 0.65, 0.75]);
const AWAY = new Vector3(0.09, -0.01, 0.06);

export function buildHandGeometry(): BufferGeometry {
	const finger = (x: number, z: number) =>
		ball(GLOVE, [0.0175, 0.0165, 0.05], [x, 0, z + 0.05], [0, x * 2.5, 0]);
	return join([
		finger(-0.03, 0.012),
		finger(0, 0),
		finger(0.03, 0.012),
		ball(GLOVE, [0.018, 0.017, 0.04], [0.055, -0.004, 0.112], [0, 0.75, 0]),
		ball(GLOVE, [0.05, 0.03, 0.055], [0, 0.003, 0.125]),
		tube(CUFF, [0.043, 0.039, 0.034], [0, 0.003, 0.185], { sides: 20, turn: [Math.PI / 2, 0, 0] })
	]);
}

export interface Hand {
	mesh: Mesh;
	size: number;
}

export function buildHand(geometry: BufferGeometry, material: Material): Hand {
	const mesh = new Mesh(geometry, material);
	mesh.visible = false;
	return { mesh, size: 0 };
}

// Strokes her head, or lets her nibble the fingertips. Returns true while the hand shows.
export function stepHand(
	hand: Hand,
	delta: number,
	{ petting, time, reach, leave }: { petting: boolean; time: number; reach: number; leave: number }
): boolean {
	const { mesh } = hand;
	const goal = petting || (reach > 0 && leave < 0.5) ? 1 : 0;
	const step = delta / GROW_SECONDS;
	hand.size += Math.min(step, Math.max(-step, goal - hand.size));
	const shown = hand.size > 0.001;
	mesh.visible = shown;
	if (!shown) return false;
	mesh.position.lerpVectors(ON_HEAD.at, AT_MOUTH.at, reach);
	mesh.quaternion.slerpQuaternions(ON_HEAD.turn, AT_MOUTH.turn, reach);
	// Goes around her cheek, not through it.
	mesh.position.addScaledVector(AWAY, Math.sin(reach * Math.PI) * 1.6 + leave);
	const stroke = Math.sin(time * STROKE_SPEED) * (1 - reach);
	mesh.position.z += stroke * 0.035;
	mesh.position.y += Math.max(0, stroke) * 0.008 * (1 - reach);
	mesh.scale.setScalar(hand.size * HAND_SIZE);
	return true;
}
