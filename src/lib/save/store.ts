export type SaveKey = 'main' | 'backup';

export interface SaveStore {
	read(key: SaveKey): Promise<unknown>;
	write(key: SaveKey, value: unknown): Promise<void>;
}
