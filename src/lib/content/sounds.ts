// Each sound has one or more recordings in static/assets/sounds. With more than one, they take turns
// by chance, so that nothing repeats like a machine.
export const sounds = {
	// --- Sundae ---
	meow: ['meow-1', 'meow-2', 'meow-3'],
	purr: ['purr'],
	sniff: ['sniff'],
	crunch: ['crunch-1', 'crunch-2', 'crunch-3'],
	nibble: ['nibble'],
	land: ['land'],

	// --- Room ---
	card: ['card'],
	cloth: ['cloth'],
	leaves: ['leaves'],
	wood: ['wood'],

	// --- Player ---
	'count-3': ['count-3'],
	'count-2': ['count-2'],
	'count-1': ['count-1'],
	found: ['found'],
	gift: ['gift'],
	empty: ['empty'],
	laser: ['laser'],
	select: ['select']
} as const satisfies Record<string, readonly string[]>;

export type SoundId = keyof typeof sounds;

export function soundPath(recording: string): string {
	return `/assets/sounds/${recording}.mp3`;
}

// A command without a sound here is silent. The scene plays what the cat does.
export const commandSounds: Record<string, SoundId> = {
	plant: 'select',
	harvest: 'select',
	sell: 'gift',
	buy: 'gift',
	give: 'gift'
};
