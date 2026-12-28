export type Tier = 'low' | 'medium' | 'high';

export interface TierSettings {
	maxPixelRatio: number;
	shadowMapSize: number;
	effectsDensity: number;
}

// --- Tier order, lowest first ---
export const TIERS: readonly Tier[] = ['low', 'medium', 'high'];

export const DEFAULT_TIER: Tier = 'medium';

export const tierSettings: Record<Tier, TierSettings> = {
	low: { maxPixelRatio: 1, shadowMapSize: 0, effectsDensity: 0 },
	medium: { maxPixelRatio: 1.5, shadowMapSize: 1024, effectsDensity: 0.5 },
	high: { maxPixelRatio: 2, shadowMapSize: 2048, effectsDensity: 1 }
};

export function isTier(value: unknown): value is Tier {
	return TIERS.includes(value as Tier);
}

export function lowerTier(tier: Tier): Tier | null {
	return TIERS[TIERS.indexOf(tier) - 1] ?? null;
}

export function higherTier(tier: Tier): Tier | null {
	return TIERS[TIERS.indexOf(tier) + 1] ?? null;
}
