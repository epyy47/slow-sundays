// Hide-and-seek: Sundae hides and the player looks for her. There is no timer to beat, no score and
// no way to lose. All times are in seconds.

export type SeekPhase = 'idle' | 'counting' | 'seeking' | 'found';

export type SeekEvent =
	| { type: 'dash' }
	| { type: 'hide'; place: string }
	| { type: 'rustle'; place: string }
	// How much of her shows, from 0 to 1.
	| { type: 'peek'; place: string; share: number }
	| { type: 'meow' }
	| { type: 'empty'; place: string }
	| { type: 'out'; place: string };

export interface Seek {
	phase: SeekPhase;
	// Where she hides, or where she hid last.
	place: string | null;
	// Time in this phase.
	elapsed: number;
	hidden: boolean;
	clues: number;
	peeks: number;
	clueIn: number;
	// The last wrong guess.
	wrong: string | null;
	// She got tired of waiting and came out without a guess.
	gaveUp: boolean;
}

export interface SeekStep {
	seek: Seek;
	events: SeekEvent[];
}

// The eyelids need this long to close. She hides behind them.
export const SHUT_SECONDS = 0.7;
export const COUNT_FROM = 3;
export const BEAT_SECONDS = 0.8;
export const COUNT_SECONDS = SHUT_SECONDS + COUNT_FROM * BEAT_SECONDS;
export const FOUND_SECONDS = 4;
export const FIRST_CLUE = 3;
export const CLUE_GAP = 5;
export const GIGGLE_SECONDS = 1.8;
export const PATIENCE_SECONDS = 150;

export function createSeek(): Seek {
	return {
		phase: 'idle',
		place: null,
		elapsed: 0,
		hidden: false,
		clues: 0,
		peeks: 0,
		clueIn: 0,
		wrong: null,
		gaveUp: false
	};
}

function same(seek: Seek): SeekStep {
	return { seek, events: [] };
}

// She never hides in the same place twice in a row.
export function startSeek(seek: Seek, places: readonly string[], random: () => number): SeekStep {
	if (seek.phase === 'counting' || seek.phase === 'seeking') return same(seek);
	const options = places.filter((place) => place !== seek.place);
	const place = options[Math.min(options.length - 1, Math.floor(random() * options.length))];
	return { seek: { ...createSeek(), phase: 'counting', place }, events: [{ type: 'dash' }] };
}

// The number to say while the eyes are shut, or null.
export function countAt({ phase, elapsed }: Seek): number | null {
	if (phase !== 'counting' || elapsed < SHUT_SECONDS) return null;
	return Math.max(1, COUNT_FROM - Math.floor((elapsed - SHUT_SECONDS) / BEAT_SECONDS));
}

function comeOut(seek: Seek, place: string, gaveUp: boolean): SeekStep {
	return {
		seek: { ...seek, phase: 'found', elapsed: 0, hidden: false, wrong: null, gaveUp },
		events: [{ type: 'out', place }]
	};
}

// Each peek shows more of her than the one before.
const PEEK_SHARES = [0.45, 0.7, 1];

function peek(seek: Seek, place: string): SeekStep {
	const share = PEEK_SHARES[Math.min(seek.peeks, PEEK_SHARES.length - 1)];
	return {
		seek: { ...seek, peeks: seek.peeks + 1, clueIn: CLUE_GAP },
		events: [{ type: 'peek', place, share }]
	};
}

// First only a rustle, then a part of her shows. After that they take turns.
function clue(before: Seek, place: string): SeekStep {
	const seek = { ...before, clues: before.clues + 1, clueIn: CLUE_GAP, wrong: null };
	if (before.clues % 2 === 1) return peek(seek, place);
	return { seek, events: [{ type: 'rustle', place }] };
}

export function stepSeek(before: Seek, delta: number): SeekStep {
	if (before.phase === 'idle') return same(before);
	const seek = { ...before, elapsed: before.elapsed + delta };
	const { place } = seek;
	if (place === null) return same(createSeek());
	if (seek.phase === 'counting') {
		if (seek.elapsed >= COUNT_SECONDS) {
			const events: SeekEvent[] = seek.hidden ? [] : [{ type: 'hide', place }];
			return {
				seek: { ...seek, phase: 'seeking', elapsed: 0, hidden: true, clueIn: FIRST_CLUE },
				events
			};
		}
		if (seek.hidden || seek.elapsed < SHUT_SECONDS) return same(seek);
		return { seek: { ...seek, hidden: true }, events: [{ type: 'hide', place }] };
	}
	if (seek.phase === 'found') {
		return same(seek.elapsed >= FOUND_SECONDS ? { ...createSeek(), place } : seek);
	}
	if (seek.elapsed >= PATIENCE_SECONDS) return comeOut(seek, place, true);
	seek.clueIn -= delta;
	return seek.clueIn > 0 ? same(seek) : clue(seek, place);
}

// Looks in one place. A wrong guess makes her giggle, which soon gives a new clue.
export function guess(seek: Seek, place: string): SeekStep {
	if (seek.phase !== 'seeking' || seek.place === null) return same(seek);
	if (place === seek.place) return comeOut(seek, place, false);
	return {
		seek: { ...seek, wrong: place, clueIn: Math.min(seek.clueIn, GIGGLE_SECONDS) },
		events: [{ type: 'empty', place }]
	};
}

// She answers when the player calls, and shows a part of herself.
export function call(seek: Seek): SeekStep {
	if (seek.phase !== 'seeking' || seek.place === null) return same(seek);
	const shown = peek({ ...seek, wrong: null }, seek.place);
	return { seek: shown.seek, events: [{ type: 'meow' }, ...shown.events] };
}

// She cannot keep still when she sees the laser.
export function tempt(seek: Seek): SeekStep {
	if (seek.phase !== 'seeking' || seek.place === null) return same(seek);
	return { seek: { ...seek, clueIn: CLUE_GAP }, events: [{ type: 'rustle', place: seek.place }] };
}
