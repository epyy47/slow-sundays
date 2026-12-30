import { hidingPlaces } from '#lib/content/room.ts';
import {
	call,
	countAt,
	createSeek,
	guess,
	hideIn,
	makeNoise,
	searched,
	startSeek,
	stepSeek,
	stopSeek,
	tempt,
	type Seek,
	type SeekEvent,
	type SeekStep
} from '#lib/core/seek.ts';

// The running game of hide-and-seek. The HUD and the scene ask for moves, and the cat takes the
// events once per frame.
class HideAndSeek {
	#seek = $state.raw<Seek>(createSeek());
	#events: SeekEvent[] = [];

	phase = $derived(this.#seek.phase);
	hider = $derived(this.#seek.hider);
	count = $derived(countAt(this.#seek));
	wrong = $derived(this.#seek.wrong);
	gaveUp = $derived(this.#seek.gaveUp);
	busy = $derived(this.phase !== 'idle' && this.phase !== 'found');
	// A tap on a hiding place is a move in the game.
	takesTaps = $derived(this.busy && this.phase !== 'counting');

	start = (): void => this.#take(startSeek(this.#seek, hidingPlaces, Math.random));

	stop = (): void => this.#take(stopSeek(this.#seek));

	// --- The player hides ---

	hideIn = (place: string): void =>
		this.#take(hideIn(this.#seek, place, hidingPlaces, Math.random));

	wiggle = (): void => this.#take(makeNoise(this.#seek));

	knock = (place: string): void => this.#take(makeNoise(this.#seek, place, hidingPlaces));

	searched = (place: string): void => this.#take(searched(this.#seek, place));

	// The places that she still wants to sniff at.
	get route(): string[] {
		return this.#seek.route;
	}

	// --- Sundae hides ---

	guess = (place: string): void => this.#take(guess(this.#seek, place));

	call = (): void => this.#take(call(this.#seek));

	tempt = (): void => this.#take(tempt(this.#seek));

	step = (delta: number): SeekEvent[] => {
		this.#take(stepSeek(this.#seek, delta));
		if (this.#events.length === 0) return this.#events;
		const events = this.#events;
		this.#events = [];
		return events;
	};

	reset = (): void => {
		this.#seek = createSeek();
		this.#events = [];
	};

	#take({ seek, events }: SeekStep): void {
		if (seek !== this.#seek) this.#seek = seek;
		if (events.length > 0) this.#events.push(...events);
	}
}

export const hideAndSeek = new HideAndSeek();
