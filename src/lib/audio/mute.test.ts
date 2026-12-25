import { describe, expect, it } from 'vitest';
import { readMuted, writeMuted } from './mute.ts';

function fakeStorage(initial: Record<string, string> = {}) {
	const data = new Map(Object.entries(initial));
	return {
		data,
		storage: {
			getItem: (key: string) => data.get(key) ?? null,
			setItem: (key: string, value: string) => {
				data.set(key, value);
			}
		}
	};
}

const broken = {
	getItem: (): string | null => {
		throw new Error('blocked');
	},
	setItem: (): void => {
		throw new Error('blocked');
	}
};

describe('readMuted', () => {
	it('is false when nothing is stored', () => {
		expect(readMuted(fakeStorage().storage)).toBe(false);
	});

	it('reads back a stored value', () => {
		const { storage } = fakeStorage();
		writeMuted(storage, true);
		expect(readMuted(storage)).toBe(true);
		writeMuted(storage, false);
		expect(readMuted(storage)).toBe(false);
	});

	it('is false when storage throws', () => {
		expect(readMuted(broken)).toBe(false);
	});
});

describe('writeMuted', () => {
	it('does not throw when storage throws', () => {
		expect(() => {
			writeMuted(broken, true);
		}).not.toThrow();
	});
});
