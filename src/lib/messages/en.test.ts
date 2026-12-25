import { describe, expect, it } from 'vitest';
import { messages } from './en.ts';

describe('duration', () => {
	it('shows seconds under a minute, rounded up', () => {
		expect(messages.duration(1)).toBe('1s');
		expect(messages.duration(45_000)).toBe('45s');
		expect(messages.duration(59_001)).toBe('1m');
	});

	it('shows minutes and seconds under an hour', () => {
		expect(messages.duration(250_000)).toBe('4m 10s');
	});

	it('shows hours and minutes from an hour up', () => {
		expect(messages.duration(3_900_000)).toBe('1h 5m');
	});

	it('leaves out a zero second or minute part', () => {
		expect(messages.duration(300_000)).toBe('5m');
		expect(messages.duration(3_600_000)).toBe('1h');
	});

	it('shows zero for no time left', () => {
		expect(messages.duration(0)).toBe('0s');
	});
});
