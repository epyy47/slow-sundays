import { soundPath, type SoundId } from '#lib/content/sounds.ts';

// A sound that is ready later than this would no longer fit what happens on the screen.
const LATEST_S = 0.35;

export interface AudioManager {
	preload: () => void;
	unlock: () => void;
	play: (soundId: SoundId) => void;
	setMuted: (muted: boolean) => void;
}

// Takes one recording by chance, but not the one that played last.
export function pickRecording(
	recordings: readonly string[],
	last: string | undefined,
	random: () => number
): string {
	const options = recordings.length > 1 ? recordings.filter((name) => name !== last) : recordings;
	return options[Math.min(options.length - 1, Math.floor(random() * options.length))];
}

export function createAudioManager(sounds: Record<SoundId, readonly string[]>): AudioManager {
	let context: AudioContext | null = null;
	let muted = false;
	const files = new Map<string, Promise<ArrayBuffer>>();
	const buffers = new Map<string, Promise<AudioBuffer>>();
	const last = new Map<SoundId, string>();

	const fetchFile = (recording: string): Promise<ArrayBuffer> => {
		const known = files.get(recording);
		if (known !== undefined) return known;
		const file = fetch(soundPath(recording)).then((response) => {
			if (!response.ok) throw new Error(`No sound file for ${recording}`);
			return response.arrayBuffer();
		});
		files.set(recording, file);
		// A lost connection may come back, so a later play tries again.
		file.catch(() => files.delete(recording));
		return file;
	};

	const decode = (recording: string, using: AudioContext): Promise<AudioBuffer> => {
		const known = buffers.get(recording);
		if (known !== undefined) return known;
		const buffer = fetchFile(recording).then((file) => using.decodeAudioData(file));
		buffers.set(recording, buffer);
		buffer.catch(() => {
			buffers.delete(recording);
			files.delete(recording);
		});
		return buffer;
	};

	const all = Object.values(sounds).flat();

	const preload = (): void => {
		for (const recording of all) void fetchFile(recording).catch(() => undefined);
	};

	// A browser allows sound only after a tap.
	const unlock = (): void => {
		try {
			if (context === null) {
				context = new AudioContext();
				for (const recording of all) void decode(recording, context).catch(() => undefined);
			}
			if (context.state !== 'running') void context.resume().catch(() => undefined);
		} catch {
			context = null;
		}
	};

	const play = (soundId: SoundId): void => {
		if (muted || context === null) return;
		const using = context;
		const recording = pickRecording(sounds[soundId], last.get(soundId), Math.random);
		last.set(soundId, recording);
		const asked = performance.now();
		void decode(recording, using)
			.then((buffer) => {
				if (muted || (performance.now() - asked) / 1000 > LATEST_S) return;
				const source = using.createBufferSource();
				source.buffer = buffer;
				source.connect(using.destination);
				source.start();
			})
			.catch(() => undefined);
	};

	const setMuted = (value: boolean): void => {
		muted = value;
	};

	return { preload, unlock, play, setMuted };
}
