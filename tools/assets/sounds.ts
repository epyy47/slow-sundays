import { execFileSync } from 'node:child_process';
import { mkdir, rm, stat } from 'node:fs/promises';
import { resolve } from 'node:path';

// Makes the game sounds from the recordings in source/sounds. Needs ffmpeg on the path, so it is
// not part of `pnpm assets`: run `node tools/assets/sounds.ts` after a change.

// --- Paths ---

const ROOT = resolve(import.meta.dirname, '../..');
const SOURCE_DIR = resolve(ROOT, 'tools/assets/source/sounds');
const OUTPUT_DIR = resolve(ROOT, 'static/assets/sounds');

const RATE = 44_100;

// --- Recipes ---

interface Recipe {
	id: string;
	source: string | (() => Float32Array);
	// Level of the loudest tenth of a second, in dB.
	level: number;
	// Longest length in seconds. The end fades out.
	seconds?: number;
	// Speed and pitch together, as with a tape.
	speed?: number;
	// Takes the sharp top off a sound.
	soften?: number;
}

const recipes: Recipe[] = [
	// --- Sundae ---
	{ id: 'meow-1', source: 'meow-1.flac', level: -17, soften: 9000 },
	{ id: 'meow-2', source: 'meow-2.flac', level: -17, soften: 9000 },
	{ id: 'meow-3', source: 'meow-3.flac', level: -17, soften: 9000 },
	{ id: 'purr', source: purr, level: -21 },
	{ id: 'sniff', source: sniff, level: -29 },
	{ id: 'crunch-1', source: 'crunch-1.mp3', level: -26, seconds: 0.5, soften: 6000 },
	{ id: 'crunch-2', source: 'crunch-2.mp3', level: -26, seconds: 0.5, soften: 6000 },
	{ id: 'crunch-3', source: 'crunch-3.mp3', level: -26, seconds: 0.5, soften: 6000 },
	{ id: 'nibble', source: 'foley-fabric-touch.flac', level: -29, seconds: 0.2 },
	{ id: 'land', source: 'impact-light-soft.flac', level: -25 },

	// --- Room ---
	{ id: 'card', source: 'foley-paper-slide.flac', level: -28, soften: 5000 },
	{ id: 'cloth', source: 'foley-fabric-slide.flac', level: -27 },
	{ id: 'leaves', source: 'leaves.mp3', level: -26, soften: 7000 },
	{ id: 'wood', source: 'foley-wood-touch.flac', level: -27, soften: 5000 },

	// --- Player ---
	{ id: 'count-3', source: 'tone-step-3.flac', level: -26 },
	{ id: 'count-2', source: 'tone-step-2.flac', level: -26 },
	{ id: 'count-1', source: 'tone-step-1.flac', level: -26 },
	{ id: 'found', source: 'notification-success-soft.flac', level: -23 },
	{ id: 'gift', source: 'notification-success-warm.flac', level: -24 },
	{ id: 'empty', source: 'pop-large-out.flac', level: -25 },
	{ id: 'laser', source: 'pop-small-in.flac', level: -31 },
	{ id: 'select', source: 'click-tap-soft.flac', level: -30 }
];

// --- Made sounds ---

// A fixed noise, so that each run gives the same file.
function noise(seed: number): () => number {
	let state = seed;
	return () => {
		state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
		return state / 2 ** 31 - 1;
	};
}

// A resonance that rings at one frequency.
function resonator(frequency: number, width: number): (input: number) => number {
	const radius = Math.exp((-Math.PI * width) / RATE);
	const turn = 2 * radius * Math.cos((2 * Math.PI * frequency) / RATE);
	const gain = 1 - radius;
	let [one, two] = [0, 0];
	return (input) => {
		const out = input * gain + turn * one - radius * radius * two;
		[two, one] = [one, out];
		return out;
	};
}

function hump(t: number): number {
	return t <= 0 || t >= 1 ? 0 : Math.sin(Math.PI * t) ** 0.6;
}

// A purr is a row of soft pulses, about 25 in a second, on the breath out and then the breath in.
function purr(): Float32Array {
	const random = noise(7);
	const seconds = 2.3;
	const out = new Float32Array(Math.round(seconds * RATE));
	const body = [
		{ ring: resonator(170, 70), gain: 0.6 },
		{ ring: resonator(330, 130), gain: 1 },
		{ ring: resonator(620, 260), gain: 0.8 },
		{ ring: resonator(1250, 600), gain: 0.35 }
	];
	const breaths = [
		{ from: 0, to: 1.2, rate: 25.5, gain: 1 },
		{ from: 1.22, to: 2.28, rate: 27.5, gain: 0.7 }
	];
	let phase = 0;
	let strength = 1;
	for (let index = 0; index < out.length; index++) {
		const time = index / RATE;
		const breath = breaths.find(({ from, to }) => time >= from && time < to);
		if (breath === undefined) continue;
		phase += (breath.rate * (1 + random() * 0.4)) / RATE;
		if (phase >= 1) {
			phase -= 1;
			strength = 0.8 + 0.25 * random();
		}
		const pulse = (0.5 - 0.5 * Math.cos(2 * Math.PI * Math.sqrt(phase))) ** 1.5;
		const share = hump((time - breath.from) / (breath.to - breath.from)) * breath.gain;
		const push = random() * (pulse * strength + 0.12) * share;
		for (const { ring, gain } of body) out[index] += ring(push) * gain;
	}
	return out;
}

// Three quick little breaths through the nose.
function sniff(): Float32Array {
	const random = noise(11);
	const out = new Float32Array(Math.round(0.72 * RATE));
	const nose = [resonator(1500, 900), resonator(2900, 1400)];
	const starts = [0.02, 0.24, 0.44];
	for (let index = 0; index < out.length; index++) {
		const time = index / RATE;
		const share = starts.reduce((sum, start) => sum + hump((time - start) / 0.13) ** 2, 0);
		out[index] = nose.reduce((sum, ring) => sum + ring(random() * share), 0);
	}
	return out;
}

// --- Audio files ---

function decode(file: string, speed: number): Float32Array {
	const filters = `asetrate=${RATE * speed},aresample=${RATE}`;
	const args = ['-v', 'error', '-i', file, '-ac', '1', '-ar', `${RATE}`];
	const raw = execFileSync('ffmpeg', [...args, '-af', filters, '-f', 'f32le', '-'], {
		maxBuffer: 2 ** 27
	});
	return new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
}

function loudest(samples: Float32Array): number {
	const size = Math.min(samples.length, RATE / 10);
	let sum = 0;
	let best = 0;
	for (let index = 0; index < samples.length; index++) {
		sum += samples[index] ** 2;
		if (index >= size) sum -= samples[index - size] ** 2;
		best = Math.max(best, sum / size);
	}
	return Math.sqrt(best);
}

const PEAK = 0.89;
const QUIET = 0.05;
const FADE_IN = 0.004;
const FADE_OUT = 0.06;

function finish(samples: Float32Array, { level, seconds = Infinity }: Recipe): Float32Array {
	const highest = samples.reduce((peak, value) => Math.max(peak, Math.abs(value)), 0);
	const isHeard = (value: number) => Math.abs(value) > highest * QUIET;
	const first = Math.max(0, samples.findIndex(isHeard) - Math.round(FADE_IN * RATE));
	const last = Math.min(samples.findLastIndex(isHeard) + 1, first + seconds * RATE);
	const kept = samples.slice(first, last);
	const gain = Math.min(10 ** (level / 20) / loudest(kept), PEAK / highest);
	const fadeOut = Math.min(FADE_OUT * RATE, kept.length / 3);
	return kept.map((value, index) => {
		const rise = Math.min(1, index / (FADE_IN * RATE));
		const fall = Math.min(1, (kept.length - 1 - index) / fadeOut);
		return value * gain * rise * fall;
	});
}

function encode(samples: Float32Array, file: string, soften?: number): void {
	const input = Buffer.from(samples.buffer, samples.byteOffset, samples.byteLength);
	const filter = soften === undefined ? [] : ['-af', `lowpass=f=${soften}`];
	const from = ['-f', 'f32le', '-ar', `${RATE}`, '-ac', '1', '-i', '-'];
	const to = ['-map_metadata', '-1', '-codec:a', 'libmp3lame', '-b:a', '80k', file];
	execFileSync('ffmpeg', ['-v', 'error', '-y', ...from, ...filter, ...to], { input });
}

// --- Main ---

async function main(): Promise<void> {
	await rm(OUTPUT_DIR, { recursive: true, force: true });
	await mkdir(OUTPUT_DIR, { recursive: true });
	for (const recipe of recipes) {
		const { id, source, speed = 1, soften } = recipe;
		const samples =
			typeof source === 'string' ? decode(resolve(SOURCE_DIR, source), speed) : source();
		const file = resolve(OUTPUT_DIR, `${id}.mp3`);
		encode(finish(samples, recipe), file, soften);
		console.log(`${id.padEnd(12)} ${String((await stat(file)).size).padStart(7)} bytes`);
	}
}

await main();
