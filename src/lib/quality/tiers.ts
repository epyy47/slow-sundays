export type Tier = 'low' | 'medium' | 'high';

export interface TierSettings {
	maxPixelRatio: number;
	shadowMapSize: number;
	effectsDensity: number;
}

// --- Tier order, lowest first ---
export const TIERS: readonly Tier[] = ['low', 'medium', 'high'];

export const DEFAULT_TIER: Tier = 'medium';

// Sharpness never drops: every tier draws at the full screen resolution with the same detailed
// shadows. Only the ambient effects thin out when a device struggles.
const SHARP = { maxPixelRatio: 3, shadowMapSize: 4096 };

export const tierSettings: Record<Tier, TierSettings> = {
	low: { ...SHARP, effectsDensity: 0 },
	medium: { ...SHARP, effectsDensity: 0.5 },
	high: { ...SHARP, effectsDensity: 1 }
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
