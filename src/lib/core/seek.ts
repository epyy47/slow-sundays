// Hide-and-seek. The player and Sundae take turns to hide. There is no timer to beat, no score and no
// way to lose. All times are in seconds.
//
// The player hides:  idle, choosing, sought, found.
// Sundae hides:      idle, counting, seeking, found.

export type Hider = 'player' | 'cat';

export type SeekPhase = 'idle' | 'choosing' | 'sought' | 'counting' | 'seeking' | 'found';

export type SeekEvent =
	// The player hides.
	| { type: 'wait' }
	| { type: 'relax' }
	| { type: 'tuck'; place: string }
	| { type: 'wiggle'; place: string }
	| { type: 'search'; route: string[]; first: boolean }
	| { type: 'caught'; place: string }
	// Sundae hides.
	| { type: 'dash' }
	| { type: 'count'; number: number }
	| { type: 'hide'; place: string }
	| { type: 'rustle'; place: string }
	// How much of her shows, from 0 to 1.
	| { type: 'peek'; place: string; share: number }
	| { type: 'meow' }
	| { type: 'empty'; place: string }
	| { type: 'out'; place: string };

export interface Seek {
	phase: SeekPhase;
	// Who hides in this round, or in the next one while nobody plays.
	hider: Hider;
	// Where the one who hides is.
	place: string | null;
	// Where Sundae hid the last time.
	last: string | null;
	// The places that Sundae still wants to sniff at.
	route: string[];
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
export const FOUND_SECONDS = 7;
export const FIRST_CLUE = 3;
export const CLUE_GAP = 5;
export const GIGGLE_SECONDS = 1.8;
export const PATIENCE_SECONDS = 150;
export const CHOOSE_SECONDS = 90;
// Wrong places that she tries before she finds the player.
const MIN_DETOURS = 1;
const MAX_DETOURS = 2;

export function createSeek(): Seek {
	return {
		phase: 'idle',
		// The real Sundae starts as the one who seeks.
		hider: 'player',
		place: null,
		last: null,
		route: [],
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

function isRunning({ phase }: Seek): boolean {
	return phase !== 'idle' && phase !== 'found';
}

function swap(hider: Hider): Hider {
	return hider === 'player' ? 'cat' : 'player';
}

// The one who sought hides in the next round.
function nextRound({ phase, hider, last }: Seek): Seek {
	return { ...createSeek(), hider: phase === 'found' ? swap(hider) : hider, last };
}

function pick<Item>(options: readonly Item[], random: () => number): Item {
	return options[Math.min(options.length - 1, Math.floor(random() * options.length))];
}

export function startSeek(seek: Seek, places: readonly string[], random: () => number): SeekStep {
	if (isRunning(seek)) return same(seek);
	const next = nextRound(seek);
	if (next.hider === 'player') {
		return { seek: { ...next, phase: 'choosing' }, events: [{ type: 'wait' }] };
	}
	// She never hides in the same place twice in a row.
	const options = places.filter((place) => place !== seek.last);
	const place = pick(options, random);
	return { seek: { ...next, phase: 'counting', place, last: place }, events: [{ type: 'dash' }] };
}

export function stopSeek(seek: Seek): SeekStep {
	if (seek.phase !== 'choosing') return same(seek);
	return { seek: nextRound(seek), events: [{ type: 'relax' }] };
}

// --- The player hides ---

export function hideIn(
	seek: Seek,
	place: string,
	places: readonly string[],
	random: () => number
): SeekStep {
	if (seek.phase !== 'choosing' || !places.includes(place)) return same(seek);
	const wrong = places.filter((other) => other !== place);
	const detours = MIN_DETOURS + Math.floor(random() * (MAX_DETOURS - MIN_DETOURS + 1));
	const route: string[] = [];
	while (route.length < Math.min(detours, MAX_DETOURS, wrong.length)) {
		route.push(
			pick(
				wrong.filter((other) => !route.includes(other)),
				random
			)
		);
	}
	route.push(place);
	return {
		seek: { ...seek, phase: 'sought', elapsed: 0, place, route },
		events: [
			{ type: 'tuck', place },
			{ type: 'search', route, first: true }
		]
	};
}

// A noise makes her look there first. At the hiding place, it gives the player away.
export function makeNoise(
	seek: Seek,
	place: string | null = seek.place,
	places: readonly string[] = []
): SeekStep {
	if (seek.phase !== 'sought' || place === null) return same(seek);
	const own = place === seek.place;
	if (!own && !places.includes(place)) return same(seek);
	const route = own ? [place] : [place, ...seek.route.filter((other) => other !== place)];
	return {
		seek: { ...seek, route },
		events: [
			{ type: own ? 'wiggle' : 'rustle', place },
			{ type: 'search', route, first: false }
		]
	};
}

// Sundae has sniffed at one place.
export function searched(seek: Seek, place: string): SeekStep {
	if (seek.phase !== 'sought') return same(seek);
	if (place === seek.place) {
		return {
			seek: { ...seek, phase: 'found', elapsed: 0, route: [] },
			events: [{ type: 'caught', place }]
		};
	}
	const route = seek.route.filter((other) => other !== place);
	return { seek: { ...seek, route }, events: [{ type: 'empty', place }] };
}

// --- Sundae hides ---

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
	if (seek.phase === 'choosing') {
		return seek.elapsed >= CHOOSE_SECONDS ? stopSeek(seek) : same(seek);
	}
	if (seek.phase === 'sought') return same(before);
	if (seek.phase === 'found') return same(seek.elapsed >= FOUND_SECONDS ? nextRound(seek) : seek);
	if (place === null) return same(createSeek());
	if (seek.phase === 'counting') {
		const number = countAt(seek);
		const counted: SeekEvent[] =
			number === null || number === countAt(before) ? [] : [{ type: 'count', number }];
		if (seek.elapsed >= COUNT_SECONDS) {
			const events: SeekEvent[] = seek.hidden ? [] : [{ type: 'hide', place }];
			return {
				seek: { ...seek, phase: 'seeking', elapsed: 0, hidden: true, clueIn: FIRST_CLUE },
				events
			};
		}
		if (seek.hidden || seek.elapsed < SHUT_SECONDS) return { seek, events: counted };
		return { seek: { ...seek, hidden: true }, events: [{ type: 'hide', place }, ...counted] };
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
