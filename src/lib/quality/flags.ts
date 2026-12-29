import { isTier, type Tier } from './tiers.ts';

export const MAX_LOAD = 64;

export interface QualityFlags {
	debug: boolean;
	tier: Tier | null;
	load: number | 'auto';
	tour: boolean;
}

function parseLoad(value: string | null): number | 'auto' {
	if (value === 'auto') return 'auto';
	const count = Math.floor(Number(value));
	if (!Number.isFinite(count) || count < 1) return 1;
	return Math.min(count, MAX_LOAD);
}

export function parseFlags(search: string): QualityFlags {
	const params = new URLSearchParams(search);
	const tier = params.get('tier');
	return {
		debug: params.has('debug') || params.has('fps') || params.has('load') || params.has('tour'),
		tier: isTier(tier) ? tier : null,
		load: parseLoad(params.get('load')),
		tour: params.has('tour')
	};
}
