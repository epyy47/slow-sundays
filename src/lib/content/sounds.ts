export type SoundId = 'plant' | 'harvest' | 'sell' | 'select';

export interface SoundNote {
	frequency: number;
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
	}
};

export const commandSounds: Record<string, SoundId> = {
	plant: 'plant',
	harvest: 'harvest',
	sell: 'sell'
};
