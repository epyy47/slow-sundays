import { describe, expect, it } from 'vitest';
import { requestPersistence } from './persist.ts';

function fakeStorage(persisted: boolean, granted: boolean) {
	const calls = { persist: 0 };
	return {
		calls,
		storage: {
			persisted: () => Promise.resolve(persisted),
			persist: () => {
				calls.persist += 1;
				return Promise.resolve(granted);
			}
		}
	};
}

describe('requestPersistence', () => {
	it('returns unsupported with no storage manager', async () => {
		expect(await requestPersistence(undefined)).toBe('unsupported');
	});

	it('returns unsupported when persist is missing', async () => {
		expect(await requestPersistence({})).toBe('unsupported');
	});

	it('returns granted when the browser grants the request', async () => {
		const { storage, calls } = fakeStorage(false, true);
		expect(await requestPersistence(storage)).toBe('granted');
		expect(calls.persist).toBe(1);
	});

	it('returns denied when the browser refuses the request', async () => {
		const { storage } = fakeStorage(false, false);
		expect(await requestPersistence(storage)).toBe('denied');
	});

	it('skips the request when storage is already persistent', async () => {
		const { storage, calls } = fakeStorage(true, false);
		expect(await requestPersistence(storage)).toBe('granted');
		expect(calls.persist).toBe(0);
	});

	it('returns denied when the request throws', async () => {
		const storage = {
			persisted: () => Promise.resolve(false),
			persist: () => Promise.reject(new Error('blocked'))
		};
		expect(await requestPersistence(storage)).toBe('denied');
	});
});
