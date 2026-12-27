import type { GameState } from '#lib/core/state.ts';
import { migrations as defaultMigrations, type Migration } from './migrations.ts';

export const SAVE_VERSION = defaultMigrations.length + 1;

export interface SaveFile {
	version: number;
	savedAt: number;
	state: GameState;
}

export function toSaveFile(state: GameState, now: number): SaveFile {
	return { version: SAVE_VERSION, savedAt: now, state };
}

export type ReadResult =
	| { status: 'empty' }
	| { status: 'loaded'; file: SaveFile }
	| { status: 'unreadable' }
	| { status: 'newer' };

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
	return typeof value === 'number' && Number.isFinite(value);
}

function isVersion(value: unknown): value is number {
	return Number.isInteger(value) && (value as number) >= 1;
}

function isPlotState(value: unknown): boolean {
	if (value === null) return true;
	return isRecord(value) && typeof value.cropId === 'string' && isFiniteNumber(value.plantedAt);
}

function isPetState(value: unknown): boolean {
	return (
		isRecord(value) &&
		isFiniteNumber(value.happiness) &&
		isFiniteNumber(value.happinessAt) &&
		isFiniteNumber(value.bond) &&
		isRecord(value.readyAt) &&
		Object.values(value.readyAt).every(isFiniteNumber)
	);
}

function isGameState(value: unknown): value is GameState {
	if (!isRecord(value)) return false;
	const { clock, coins, plots, inventory, pets } = value;
	return (
		isRecord(clock) &&
		isFiniteNumber(clock.gameTime) &&
		isFiniteNumber(clock.lastSeen) &&
		isFiniteNumber(coins) &&
		isRecord(plots) &&
		Object.values(plots).every(isPlotState) &&
		isRecord(inventory) &&
		Object.values(inventory).every(isFiniteNumber) &&
		isRecord(pets) &&
		Object.values(pets).every(isPetState)
	);
}

function isSaveFile(value: Record<string, unknown>): boolean {
	return isVersion(value.version) && isFiniteNumber(value.savedAt) && isGameState(value.state);
}

function migrate(data: Record<string, unknown>, migrations: Migration[]): Record<string, unknown> {
	let current = data;
	for (let version = data.version as number; version <= migrations.length; version += 1) {
		current = { ...migrations[version - 1](current), version: version + 1 };
	}
	return current;
}

export function readSaveFile(
	raw: unknown,
	migrations: Migration[] = defaultMigrations
): ReadResult {
	if (raw === undefined || raw === null) return { status: 'empty' };
	if (!isRecord(raw) || !isVersion(raw.version)) return { status: 'unreadable' };
	if (raw.version > migrations.length + 1) return { status: 'newer' };
	try {
		const migrated = migrate(raw, migrations);
		if (!isSaveFile(migrated)) return { status: 'unreadable' };
		return { status: 'loaded', file: migrated as unknown as SaveFile };
	} catch {
		return { status: 'unreadable' };
	}
}
