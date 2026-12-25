const MUTED_KEY = 'slow-sundays:muted';

export interface MuteStorage {
	getItem: (key: string) => string | null;
	setItem: (key: string, value: string) => void;
}

export function readMuted(storage: MuteStorage): boolean {
	try {
		return storage.getItem(MUTED_KEY) === '1';
	} catch {
		return false;
	}
}

export function writeMuted(storage: MuteStorage, muted: boolean): void {
	try {
		storage.setItem(MUTED_KEY, muted ? '1' : '0');
	} catch {
		return;
	}
}
