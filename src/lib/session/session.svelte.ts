import { createAudioManager } from '#lib/audio/manager.ts';
import { readMuted, writeMuted } from '#lib/audio/mute.ts';
import { soundFor } from '#lib/audio/sounds.ts';
import { crops } from '#lib/content/crops.ts';
import { items } from '#lib/content/items.ts';
import { pets } from '#lib/content/pets.ts';
import { plots } from '#lib/content/plots.ts';
import { furniture, games } from '#lib/content/room.ts';
import { sounds, type SoundId } from '#lib/content/sounds.ts';
import { advanceClock, gameTimeAt } from '#lib/core/clock.ts';
import { applyCommand, type Command, type CommandResult } from '#lib/core/commands.ts';
import { createInitialState, type GameState } from '#lib/core/state.ts';
import { loadGame, saveGame } from '#lib/save/game.ts';
import { createIndexedDbStore } from '#lib/save/indexeddb.ts';
import { requestPersistence } from '#lib/save/persist.ts';
import type { SaveStore } from '#lib/save/store.ts';
import { createSandboxState } from './sandbox.ts';

const TICK_MS = 250;

const rewards = [...furniture, ...games];

export type SessionStatus = 'loading' | 'playing' | 'newer';

export type CommandListener = (command: Command, before: GameState) => void;

class Session {
	status = $state<SessionStatus>('loading');
	state = $state.raw<GameState | null>(null);
	gameTime = $state(0);
	selectedCropId = $state(crops[0].id);
	saveFailed = $state(false);
	muted = $state(false);

	#store: SaveStore | null = null;
	#saves: Promise<void> = Promise.resolve();
	#audio = createAudioManager(sounds);
	#persistenceRequested = false;
	#listeners = new Set<CommandListener>();

	// --- Lifecycle ---

	start = ({ sandbox = false }: { sandbox?: boolean } = {}): (() => void) => {
		let stopped = false;

		const begin = (state: GameState, store: SaveStore | null) => {
			if (stopped) return;
			this.#store = store;
			this.saveFailed = store === null && !sandbox;
			this.state = state;
			this.gameTime = state.clock.gameTime;
			this.status = 'playing';
		};

		const beginInMemory = () => {
			begin(createInitialState({ plots, pets }, Date.now()), null);
		};

		const load = async () => {
			const store = createIndexedDbStore(window.indexedDB);
			const loaded = await loadGame(store, { plots, pets }, Date.now());
			if (stopped) return;
			if (loaded.status === 'newer') {
				this.#store = null;
				this.state = null;
				this.status = 'newer';
				return;
			}
			begin(loaded.state, store);
		};

		if (sandbox) begin(createSandboxState({ plots, pets }, crops, Date.now()), null);
		else void load().catch(beginInMemory);

		const storage = this.#settings();
		if (storage !== null) {
			this.muted = readMuted(storage);
			this.#audio.setMuted(this.muted);
		}

		this.#audio.preload();

		const onGesture = () => {
			this.#audio.unlock();
		};

		const tick = () => {
			if (this.state === null) return;
			this.gameTime = gameTimeAt(this.state.clock, Date.now());
		};

		const onVisibilityChange = () => {
			this.#advance();
			if (document.visibilityState === 'hidden') this.#queueSave();
		};

		const onPageHide = () => {
			this.#advance();
			this.#queueSave();
		};

		const interval = setInterval(tick, TICK_MS);
		document.addEventListener('visibilitychange', onVisibilityChange);
		window.addEventListener('pagehide', onPageHide);
		window.addEventListener('pointerup', onGesture);
		window.addEventListener('keydown', onGesture);

		return () => {
			stopped = true;
			clearInterval(interval);
			document.removeEventListener('visibilitychange', onVisibilityChange);
			window.removeEventListener('pagehide', onPageHide);
			window.removeEventListener('pointerup', onGesture);
			window.removeEventListener('keydown', onGesture);
		};
	};

	// --- Commands ---

	send = (command: Command): CommandResult | null => {
		if (this.state === null) return null;
		const before = this.state;
		const result = applyCommand(before, command, Date.now(), {
			crops,
			furniture: rewards,
			items,
			pets
		});
		this.state = result.state;
		this.gameTime = result.state.clock.gameTime;
		if (result.ok) this.#queueSave();
		const sound = soundFor(command.type, result.ok);
		if (sound !== null) this.#audio.play(sound);
		if (result.ok) for (const listener of this.#listeners) listener(command, before);
		if (result.ok && !this.#persistenceRequested) {
			this.#persistenceRequested = true;
			const storage: StorageManager | undefined = navigator.storage;
			void requestPersistence(storage);
		}
		return result;
	};

	onCommand = (listener: CommandListener): (() => void) => {
		this.#listeners.add(listener);
		return () => {
			this.#listeners.delete(listener);
		};
	};

	selectCrop = (cropId: string): void => {
		if (cropId === this.selectedCropId) return;
		this.selectedCropId = cropId;
		this.#audio.play('select');
	};

	// --- Audio ---

	play = (sound: SoundId): void => {
		this.#audio.play(sound);
	};

	toggleMute = (): void => {
		this.muted = !this.muted;
		this.#audio.setMuted(this.muted);
		const storage = this.#settings();
		if (storage !== null) writeMuted(storage, this.muted);
		if (!this.muted) this.#audio.play('select');
	};

	#settings(): Storage | null {
		try {
			return window.localStorage;
		} catch {
			return null;
		}
	}

	// --- Clock ---

	#advance(): void {
		if (this.state === null) return;
		this.state = advanceClock(this.state, Date.now());
		this.gameTime = this.state.clock.gameTime;
	}

	// --- Save ---

	#queueSave(): void {
		const store = this.#store;
		const state = this.state;
		if (store === null || state === null) return;
		this.#saves = this.#saves
			.then(() => saveGame(store, state, Date.now()))
			.catch(() => {
				this.saveFailed = true;
			});
	}
}

export const session = new Session();
