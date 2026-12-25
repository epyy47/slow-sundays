import type { ClockState, GameState } from './state.ts';

export const MAX_GAP_MS = 24 * 60 * 60 * 1000;

export function gameTimeAt(clock: ClockState, now: number): number {
	const gap = Math.min(Math.max(0, now - clock.lastSeen), MAX_GAP_MS);
	return clock.gameTime + gap;
}

export function advanceClock(state: GameState, now: number): GameState {
	return { ...state, clock: { gameTime: gameTimeAt(state.clock, now), lastSeen: now } };
}
