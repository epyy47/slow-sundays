import type { SaveKey, SaveStore } from './store.ts';

const DATABASE_NAME = 'slow-sundays';
const DATABASE_VERSION = 1;
const STORE_NAME = 'save';

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
	return new Promise((resolve, reject) => {
		request.onsuccess = () => resolve(request.result);
		request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'));
	});
}

function transactionToPromise(transaction: IDBTransaction): Promise<void> {
	return new Promise((resolve, reject) => {
		transaction.oncomplete = () => resolve();
		transaction.onerror = () => reject(transaction.error ?? new Error('IndexedDB write failed'));
		transaction.onabort = () => reject(transaction.error ?? new Error('IndexedDB write aborted'));
	});
}

function openDatabase(factory: IDBFactory): Promise<IDBDatabase> {
	const request = factory.open(DATABASE_NAME, DATABASE_VERSION);
	request.onupgradeneeded = () => {
		request.result.createObjectStore(STORE_NAME);
	};
	return requestToPromise(request);
}

export function createIndexedDbStore(factory: IDBFactory): SaveStore {
	let database: Promise<IDBDatabase> | undefined;
	const open = () => (database ??= openDatabase(factory));

	return {
		async read(key: SaveKey): Promise<unknown> {
			const db = await open();
			const store = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME);
			return requestToPromise<unknown>(store.get(key));
		},
		async write(key: SaveKey, value: unknown): Promise<void> {
			const db = await open();
			const transaction = db.transaction(STORE_NAME, 'readwrite');
			transaction.objectStore(STORE_NAME).put(value, key);
			await transactionToPromise(transaction);
		}
	};
}
