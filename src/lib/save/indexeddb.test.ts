import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { createIndexedDbStore } from './indexeddb.ts';

describe('createIndexedDbStore', () => {
	it('returns undefined for a missing key', async () => {
		const store = createIndexedDbStore(new IDBFactory());
		expect(await store.read('main')).toBeUndefined();
	});

	it('returns the value that was written', async () => {
		const store = createIndexedDbStore(new IDBFactory());
		await store.write('main', { inventory: { snack: 7 }, pets: {} });
		expect(await store.read('main')).toEqual({ inventory: { snack: 7 }, pets: {} });
	});

	it('replaces the value for the same key and keeps other keys', async () => {
		const store = createIndexedDbStore(new IDBFactory());
		await store.write('main', 1);
		await store.write('backup', 'kept');
		await store.write('main', 2);
		expect(await store.read('main')).toBe(2);
		expect(await store.read('backup')).toBe('kept');
	});

	it('keeps the data for a second store on the same factory', async () => {
		const factory = new IDBFactory();
		await createIndexedDbStore(factory).write('main', 'saved');
		expect(await createIndexedDbStore(factory).read('main')).toBe('saved');
	});
});
