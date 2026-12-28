import { describe, expect, it } from 'vitest';
import { ambientDensity, motionProfile } from './motion.ts';

describe('motionProfile', () => {
	it('keeps all motion when the system setting is off', () => {
		expect(motionProfile(false)).toEqual({
			reduced: false,
			ambient: true,
			particles: 'full',
			hudTransitions: 'full',
			cameraEase: true
		});
	});

	it('turns ambient motion off and uses fades when the system setting is on', () => {
		expect(motionProfile(true)).toEqual({
			reduced: true,
			ambient: false,
			particles: 'fade',
			hudTransitions: 'fade',
			cameraEase: false
		});
	});
});

describe('ambientDensity', () => {
	it('is the tier density with full motion', () => {
		expect(ambientDensity(0.5, motionProfile(false))).toBe(0.5);
	});

	it('is zero with reduced motion', () => {
		expect(ambientDensity(1, motionProfile(true))).toBe(0);
	});
});
