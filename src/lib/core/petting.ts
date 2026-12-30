export type PettingReaction = 'purr' | 'warn' | 'chomp';

export interface Petting {
	// How much petting she has had lately. It fades while the hand rests.
	amount: number;
	at: number;
}

const FADE_SECONDS = 2;
const WARN_FROM = 4;
const CHOMP_FROM = 7;

export function createPetting(): Petting {
	return { amount: 0, at: 0 };
}

// Counts one stroke at a time in seconds, and tells how she takes it.
export function addStroke(
	petting: Petting,
	now: number
): { petting: Petting; reaction: PettingReaction } {
	const faded = Math.max(0, petting.amount - (now - petting.at) / FADE_SECONDS);
	const amount = Math.min(CHOMP_FROM, faded + 1);
	const reaction = amount > CHOMP_FROM - 1 ? 'chomp' : amount > WARN_FROM - 1 ? 'warn' : 'purr';
	return { petting: { amount, at: now }, reaction };
}
