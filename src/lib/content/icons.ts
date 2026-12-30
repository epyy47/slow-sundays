const ICON_IDS = ['kibble', 'fish-treat', 'yarn-ball', 'cat', 'heart'] as const;

export type IconId = (typeof ICON_IDS)[number];

export const icons: Record<string, string> = Object.fromEntries(
	ICON_IDS.map((id) => [id, `assets/icons/${id}.webp`])
);
