export interface MotionProfile {
	reduced: boolean;
	ambient: boolean;
	particles: 'full' | 'fade';
	hudTransitions: 'full' | 'fade';
	cameraEase: boolean;
}

export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

export function motionProfile(reduced: boolean): MotionProfile {
	return {
		reduced,
		ambient: !reduced,
		particles: reduced ? 'fade' : 'full',
		hudTransitions: reduced ? 'fade' : 'full',
		cameraEase: !reduced
	};
}

export function ambientDensity(tierDensity: number, profile: MotionProfile): number {
	return profile.ambient ? tierDensity : 0;
}
