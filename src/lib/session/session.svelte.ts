import { crops } from '#lib/content/crops.ts';
import { plots } from '#lib/content/plots.ts';
import { advanceClock, gameTimeAt } from '#lib/core/clock.ts';
import { applyCommand, type Command, type CommandResult } from '#lib/core/commands.ts';
import { createInitialState, type GameState } from '#lib/core/state.ts';
import { loadGame, saveGame } from '#lib/save/game.ts';
import { createIndexedDbStore } from '#lib/save/indexeddb.ts';
import type { SaveStore } from '#lib/save/store.ts';

const TICK_MS = 250;

export type SessionStatus = 'loading' | 'playing' | 'newer';

class Session {
	status = $state<SessionStatus>('loading');
	state = $state.raw<GameState | null>(null);
	gameTime = $state(0);
	selectedCropId = $state(crops[0].id);
	saveFailed = $state(false);

	#store: SaveStore | null = null;
	#saves: Promise<void> = Promise.resolve();

	// --- Lifecycle ---

	start = (): (() => void) => {
		let stopped = false;

		const begin = (state: GameState, store: SaveStore | null) => {
			if (stopped) return;
			this.#store = store;
			this.saveFailed = store === null;
			this.state = state;
			this.gameTime = state.clock.gameTime;
			this.status = 'playing';
		};

		const beginInMemory = () => {
			begin(createInitialState(plots, Date.now()), null);
		};

		const load = async () => {
			const store = createIndexedDbStore(window.indexedDB);
			const loaded = await loadGame(store, plots, Date.now());
			if (stopped) return;
			if (loaded.status === 'newer') {
				this.#store = null;
				this.state = null;
				this.status = 'newer';
				return;
			}
			begin(loaded.state, store);
		};

		void load().catch(beginInMemory);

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

		return () => {
			stopped = true;
			clearInterval(interval);
			document.removeEventListener('visibilitychange', onVisibilityChange);
			window.removeEventListener('pagehide', onPageHide);
		};
	};

	// --- Commands ---

	send = (command: Command): CommandResult | null => {
		if (this.state === null) return null;
		const result = applyCommand(this.state, command, Date.now(), { crops });
		this.state = result.state;
		this.gameTime = result.state.clock.gameTime;
		if (result.ok) this.#queueSave();
		return result;
	};

	selectCrop = (cropId: string): void => {
		this.selectedCropId = cropId;
	};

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
