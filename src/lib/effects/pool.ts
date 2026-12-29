export interface ParticleInit {
	x: number;
	y: number;
	z: number;
	vx: number;
	vy: number;
	vz: number;
	gravity: number;
	drag: number;
	life: number;
	sizeStart: number;
	sizePeak: number;
	sizeEnd: number;
	fadeIn: number;
	fadeOut: number;
	r: number;
	g: number;
	b: number;
	shape: number;
	spin: number;
	spinRate: number;
	wobble: number;
	phase: number;
}

// --- Field offsets ---
export const FIELD = {
	X: 0,
	Y: 1,
	Z: 2,
	VX: 3,
	VY: 4,
	VZ: 5,
	AGE: 6,
	LIFE: 7,
	GRAVITY: 8,
	DRAG: 9,
	SIZE_START: 10,
	SIZE_PEAK: 11,
	SIZE_END: 12,
	FADE_IN: 13,
	FADE_OUT: 14,
	R: 15,
	G: 16,
	B: 17,
	SHAPE: 18,
	SPIN: 19,
	SPIN_RATE: 20,
	WOBBLE: 21,
	PHASE: 22,
	SIZE: 23,
	ALPHA: 24,
	STRIDE: 25
} as const;

const PEAK_AT = 0.25;
const WOBBLE_RATE = 2.4;

export class ParticlePool {
	readonly capacity: number;
	readonly data: Float32Array;
	count = 0;

	constructor(capacity: number) {
		if (!Number.isInteger(capacity) || capacity < 1) {
			throw new RangeError('The capacity must be a positive integer');
		}
		this.capacity = capacity;
		this.data = new Float32Array(capacity * FIELD.STRIDE);
	}

	get(slot: number, field: number): number {
		return this.data[slot * FIELD.STRIDE + field];
	}

	spawn(init: ParticleInit): number {
		if (!(init.life > 0)) return -1;
		const slot = this.count < this.capacity ? this.count++ : this.#oldest();
		const data = this.data;
		const at = slot * FIELD.STRIDE;
		data[at + FIELD.X] = init.x;
		data[at + FIELD.Y] = init.y;
		data[at + FIELD.Z] = init.z;
		data[at + FIELD.VX] = init.vx;
		data[at + FIELD.VY] = init.vy;
		data[at + FIELD.VZ] = init.vz;
		data[at + FIELD.AGE] = 0;
		data[at + FIELD.LIFE] = init.life;
		data[at + FIELD.GRAVITY] = init.gravity;
		data[at + FIELD.DRAG] = init.drag;
		data[at + FIELD.SIZE_START] = init.sizeStart;
		data[at + FIELD.SIZE_PEAK] = init.sizePeak;
		data[at + FIELD.SIZE_END] = init.sizeEnd;
		data[at + FIELD.FADE_IN] = init.fadeIn;
		data[at + FIELD.FADE_OUT] = init.fadeOut;
		data[at + FIELD.R] = init.r;
		data[at + FIELD.G] = init.g;
		data[at + FIELD.B] = init.b;
		data[at + FIELD.SHAPE] = init.shape;
		data[at + FIELD.SPIN] = init.spin;
		data[at + FIELD.SPIN_RATE] = init.spinRate;
		data[at + FIELD.WOBBLE] = init.wobble;
		data[at + FIELD.PHASE] = init.phase;
		data[at + FIELD.SIZE] = init.sizeStart;
		data[at + FIELD.ALPHA] = init.fadeIn > 0 ? 0 : 1;
		return slot;
	}

	step(delta: number): void {
		const data = this.data;
		let slot = 0;
		while (slot < this.count) {
			const at = slot * FIELD.STRIDE;
			const age = data[at + FIELD.AGE] + delta;
			const life = data[at + FIELD.LIFE];
			if (age >= life) {
				this.#release(slot);
				continue;
			}
			data[at + FIELD.AGE] = age;

			// --- Motion ---
			const keep = Math.max(0, 1 - data[at + FIELD.DRAG] * delta);
			const vx = data[at + FIELD.VX] * keep;
			const vy = data[at + FIELD.VY] * keep - data[at + FIELD.GRAVITY] * delta;
			const vz = data[at + FIELD.VZ] * keep;
			data[at + FIELD.VX] = vx;
			data[at + FIELD.VY] = vy;
			data[at + FIELD.VZ] = vz;
			const wobble = data[at + FIELD.WOBBLE];
			const swing = data[at + FIELD.PHASE] + age * WOBBLE_RATE;
			data[at + FIELD.X] += (vx + wobble * Math.sin(swing)) * delta;
			data[at + FIELD.Y] += vy * delta;
			data[at + FIELD.Z] += (vz + wobble * Math.cos(swing)) * delta;
			data[at + FIELD.SPIN] += data[at + FIELD.SPIN_RATE] * delta;

			// --- Size ---
			const t = age / life;
			const peak = data[at + FIELD.SIZE_PEAK];
			data[at + FIELD.SIZE] =
				t < PEAK_AT
					? mix(data[at + FIELD.SIZE_START], peak, t / PEAK_AT)
					: mix(peak, data[at + FIELD.SIZE_END], (t - PEAK_AT) / (1 - PEAK_AT));

			// --- Alpha ---
			const fadeIn = data[at + FIELD.FADE_IN];
			const fadeOut = data[at + FIELD.FADE_OUT];
			const rise = t < fadeIn ? t / fadeIn : 1;
			const fall = t > fadeOut ? (1 - t) / (1 - fadeOut) : 1;
			data[at + FIELD.ALPHA] = rise * fall;

			slot++;
		}
	}

	clear(): void {
		this.count = 0;
	}

	// --- Slots ---
	#release(slot: number): void {
		const last = --this.count;
		if (slot === last) return;
		const from = last * FIELD.STRIDE;
		this.data.copyWithin(slot * FIELD.STRIDE, from, from + FIELD.STRIDE);
	}

	#oldest(): number {
		const data = this.data;
		let oldest = 0;
		let age = -1;
		for (let slot = 0; slot < this.count; slot++) {
			const candidate = data[slot * FIELD.STRIDE + FIELD.AGE];
			if (candidate > age) {
				age = candidate;
				oldest = slot;
			}
		}
		return oldest;
	}
}

function mix(from: number, to: number, t: number): number {
	return from + (to - from) * t;
}
