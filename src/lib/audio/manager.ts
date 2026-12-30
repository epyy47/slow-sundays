import type { SoundDefinition, SoundId } from '#lib/content/sounds.ts';

const ATTACK_S = 0.01;
const TAIL_S = 0.02;
const SILENT = 0.0001;

export interface AudioManager {
	unlock: () => void;
	play: (soundId: SoundId) => void;
	setMuted: (muted: boolean) => void;
}

export function createAudioManager(sounds: Record<SoundId, SoundDefinition>): AudioManager {
	let context: AudioContext | null = null;
	let muted = false;

	const unlock = (): void => {
		try {
			context ??= new AudioContext();
			if (context.state !== 'running') void context.resume().catch(() => undefined);
		} catch {
			context = null;
		}
	};

	const play = (soundId: SoundId): void => {
		if (muted) return;
		unlock();
		if (context === null) return;
		const sound = sounds[soundId];
		const now = context.currentTime;
		for (const note of sound.notes) {
			const start = now + note.startMs / 1000;
			const end = start + note.durationMs / 1000;
			const oscillator = context.createOscillator();
			const gain = context.createGain();
			oscillator.type = sound.wave;
			oscillator.frequency.setValueAtTime(note.frequency, start);
			if (note.glideTo !== undefined)
				oscillator.frequency.linearRampToValueAtTime(note.glideTo, end);
			gain.gain.setValueAtTime(SILENT, start);
			gain.gain.linearRampToValueAtTime(sound.volume, start + ATTACK_S);
			gain.gain.exponentialRampToValueAtTime(SILENT, end);
			oscillator.connect(gain).connect(context.destination);
			oscillator.start(start);
			oscillator.stop(end + TAIL_S);
		}
	};

	const setMuted = (value: boolean): void => {
		muted = value;
	};

	return { unlock, play, setMuted };
}
