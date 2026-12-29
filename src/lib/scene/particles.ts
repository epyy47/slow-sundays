import { emit } from '#lib/effects/emit.ts';
import { ParticlePool } from '#lib/effects/pool.ts';
import { POOL_CAPACITY, recipes, type EffectId } from '#lib/effects/recipes.ts';
import { quality } from '#lib/quality/quality.svelte.ts';

export const pool = new ParticlePool(POOL_CAPACITY);

export function burst(effect: EffectId, x: number, y: number, z: number, tint?: string): void {
	emit(pool, recipes[effect], x, y, z, quality.motion.particles, Math.random, tint);
}

export function drift(effect: EffectId, x: number, y: number, z: number): void {
	emit(pool, recipes[effect], x, y, z, 'full');
}
