import { commandSounds, type SoundId } from '#lib/content/sounds.ts';

export function soundFor(commandType: string, ok: boolean): SoundId | null {
	if (!ok || !Object.hasOwn(commandSounds, commandType)) return null;
	return commandSounds[commandType];
}
