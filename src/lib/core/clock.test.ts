import { describe, expect, it } from 'vitest';
import { advanceClock, gameTimeAt } from './clock.ts';

const HOUR = 3_600_000;
const clock = { gameTime: 100, lastSeen: 50_000 };

describe('gameTimeAt', () => {
	it('adds a forward gap in full', () => {
		expect(gameTimeAt(clock, 50_400)).toBe(500);
	});

	it('adds nothing for a backward clock', () => {
		expect(gameTimeAt(clock, 50_000 - HOUR)).toBe(100);
	});

	it('adds the full gap at exactly 24 hours', () => {
		expect(gameTimeAt(clock, 50_000 + 24 * HOUR)).toBe(100 + 24 * HOUR);
	});

	it('adds 24 hours for a longer gap', () => {
		expect(gameTimeAt(clock, 50_000 + 9000 * HOUR)).toBe(100 + 24 * HOUR);
	});
});

describe('advanceClock', () => {
	const state = { clock, coins: 4, plots: { a: null }, inventory: { fast: 1 }, pets: {} };

	it('commits the game time and the device time', () => {
		expect(advanceClock(state, 50_400)).toEqual({
			...state,
			clock: { gameTime: 500, lastSeen: 50_400 }
		});
	});

	it('follows a backward clock so that growth resumes from the new device time', () => {
		const back = advanceClock(state, 50_000 - HOUR);
		expect(back.clock).toEqual({ gameTime: 100, lastSeen: 50_000 - HOUR });
		expect(advanceClock(back, 50_000 - HOUR + 300).clock.gameTime).toBe(400);
	});
});
