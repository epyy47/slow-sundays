export type SoundId =
	| 'plant'
	| 'harvest'
	| 'sell'
	| 'select'
	| 'buy'
	| 'give'
	| 'stroke'
	| 'chomp'
	| 'meow'
	| 'rustle'
	| 'empty'
	| 'found';

export interface SoundNote {
	frequency: number;
	// The note slides to this frequency.
	glideTo?: number;
	startMs: number;
	durationMs: number;
}

export interface SoundDefinition {
	wave: 'sine' | 'triangle' | 'square';
	volume: number;
	notes: SoundNote[];
}

export const sounds: Record<SoundId, SoundDefinition> = {
	plant: {
		wave: 'sine',
		volume: 0.5,
		notes: [
			{ frequency: 196, startMs: 0, durationMs: 90 },
			{ frequency: 147, startMs: 60, durationMs: 140 }
		]
	},
	harvest: {
		wave: 'triangle',
		volume: 0.45,
		notes: [
			{ frequency: 523, startMs: 0, durationMs: 110 },
			{ frequency: 784, startMs: 80, durationMs: 200 }
		]
	},
	sell: {
		wave: 'triangle',
		volume: 0.4,
		notes: [
			{ frequency: 988, startMs: 0, durationMs: 90 },
			{ frequency: 1319, startMs: 70, durationMs: 90 },
			{ frequency: 1568, startMs: 140, durationMs: 260 }
		]
	},
	select: {
		wave: 'sine',
		volume: 0.3,
		notes: [{ frequency: 660, startMs: 0, durationMs: 70 }]
	},
	buy: {
		wave: 'triangle',
		volume: 0.4,
		notes: [
			{ frequency: 784, startMs: 0, durationMs: 80 },
			{ frequency: 1047, startMs: 70, durationMs: 160 }
		]
	},
	give: {
		wave: 'sine',
		volume: 0.45,
		notes: [
			{ frequency: 440, startMs: 0, durationMs: 100 },
			{ frequency: 554, startMs: 90, durationMs: 100 },
			{ frequency: 659, startMs: 180, durationMs: 220 }
		]
	},
	stroke: {
		wave: 'sine',
		volume: 0.35,
		notes: [
			{ frequency: 110, startMs: 0, durationMs: 180 },
			{ frequency: 123, startMs: 160, durationMs: 180 },
			{ frequency: 110, startMs: 320, durationMs: 240 }
		]
	},
	chomp: {
		wave: 'triangle',
		volume: 0.3,
		notes: [0, 350, 700, 1050].map((startMs) => ({ frequency: 392, startMs, durationMs: 60 }))
	},
	meow: {
		wave: 'triangle',
		volume: 0.3,
		notes: [
			{ frequency: 520, glideTo: 860, startMs: 0, durationMs: 190 },
			{ frequency: 860, glideTo: 560, startMs: 130, durationMs: 380 }
		]
	},
	rustle: {
		wave: 'triangle',
		volume: 0.16,
		notes: [0, 90, 170, 280, 350].map((startMs, index) => ({
			frequency: index % 2 ? 210 : 260,
			startMs,
			durationMs: 60
		}))
	},
	empty: {
		wave: 'sine',
		volume: 0.4,
		notes: [
			{ frequency: 330, glideTo: 300, startMs: 0, durationMs: 130 },
			{ frequency: 247, glideTo: 196, startMs: 140, durationMs: 240 }
		]
	},
	found: {
		wave: 'triangle',
		volume: 0.4,
		notes: [
			{ frequency: 523, startMs: 0, durationMs: 110 },
			{ frequency: 659, startMs: 90, durationMs: 110 },
			{ frequency: 784, startMs: 180, durationMs: 110 },
			{ frequency: 1047, startMs: 270, durationMs: 320 }
		]
	}
};

export const commandSounds: Record<string, SoundId> = {
	plant: 'plant',
	harvest: 'harvest',
	sell: 'sell',
	buy: 'buy',
	give: 'give',
	stroke: 'stroke',
	use: 'give'
};
