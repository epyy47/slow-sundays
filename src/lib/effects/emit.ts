import { linearRgb } from './colour.ts';
import type { ParticleInit, ParticlePool } from './pool.ts';
import { SHAPES, type EffectRecipe, type Range } from './recipes.ts';

export type ParticleMode = 'full' | 'fade';

// --- Size spread ---
const SIZE_MIN = 0.75;
const SIZE_MAX = 1.2;

// --- Fade ---
export const FADE_SECONDS = 0.45;
export const FADE_COUNT = 4;
const FADE_SPREAD = 0.16;
const FADE_RISE = 0.25;
const FADE_IN = 0.25;
const FADE_OUT = 0.4;

const TURN = Math.PI * 2;

const scratch: ParticleInit = {
	x: 0,
	y: 0,
	z: 0,
	vx: 0,
	vy: 0,
	vz: 0,
	gravity: 0,
	drag: 0,
	life: 0,
	sizeStart: 0,
	sizePeak: 0,
	sizeEnd: 0,
	fadeIn: 0,
	fadeOut: 0,
	r: 0,
	g: 0,
	b: 0,
	shape: 0,
	spin: 0,
	spinRate: 0,
	wobble: 0,
	phase: 0
};

function pick(range: Range, random: () => number): number {
	return range[0] + (range[1] - range[0]) * random();
}

function signed(limit: number, random: () => number): number {
	return (random() * 2 - 1) * limit;
}

export function emit(
	pool: ParticlePool,
	recipe: EffectRecipe,
	x: number,
	y: number,
	z: number,
	mode: ParticleMode,
	random: () => number = Math.random,
	tint?: string
): number {
	const fade = mode === 'fade';
	const count = fade ? Math.min(recipe.count, FADE_COUNT) : recipe.count;
	const spread = fade ? recipe.radius + FADE_SPREAD : recipe.radius;
	const init = scratch;
	init.shape = SHAPES.indexOf(recipe.shape);

	for (let index = 0; index < count; index++) {
		// --- Place ---
		const bearing = random() * TURN;
		const reach = spread * Math.sqrt(random());
		init.x = x + Math.cos(bearing) * reach;
		init.y = fade ? y + random() * FADE_RISE : y;
		init.z = z + Math.sin(bearing) * reach;

		// --- Colour ---
		const useTint = tint !== undefined && index % 2 === 1;
		const pickAt = Math.min(
			recipe.colours.length - 1,
			Math.floor(random() * recipe.colours.length)
		);
		const [r, g, b] = linearRgb(useTint ? tint : recipe.colours[pickAt]);
		init.r = r;
		init.g = g;
		init.b = b;

		// --- Size ---
		const scale = SIZE_MIN + (SIZE_MAX - SIZE_MIN) * random();
		init.sizePeak = recipe.size[1] * scale;
		init.spin = signed(recipe.roll, random);
		init.phase = random() * TURN;

		if (fade) {
			init.vx = 0;
			init.vy = 0;
			init.vz = 0;
			init.gravity = 0;
			init.drag = 0;
			init.life = FADE_SECONDS;
			init.sizeStart = init.sizePeak;
			init.sizeEnd = init.sizePeak;
			init.fadeIn = FADE_IN;
			init.fadeOut = FADE_OUT;
			init.spinRate = 0;
			init.wobble = 0;
		} else {
			const heading = random() * TURN;
			const speed = pick(recipe.speed, random);
			init.vx = Math.cos(heading) * speed + recipe.drift[0];
			init.vy = pick(recipe.lift, random) + recipe.drift[1];
			init.vz = Math.sin(heading) * speed + recipe.drift[2];
			init.gravity = recipe.gravity;
			init.drag = recipe.drag;
			init.life = pick(recipe.life, random);
			init.sizeStart = recipe.size[0] * scale;
			init.sizeEnd = recipe.size[2] * scale;
			init.fadeIn = recipe.fade[0];
			init.fadeOut = recipe.fade[1];
			init.spinRate = signed(recipe.spin, random);
			init.wobble = recipe.wobble;
		}

		pool.spawn(init);
	}

	return count;
}
