export interface CropModel {
	growing: readonly string[];
	ready: string;
	scale: number;
	lift: number;
}

export const cropModels: Record<string, CropModel> = {
	radish: {
		growing: ['crop-radish-1', 'crop-radish-2', 'crop-radish-3'],
		ready: 'crop-radish-4',
		scale: 1.35,
		lift: 0.05
	},
	carrot: {
		growing: ['crop-carrot-1', 'crop-carrot-2', 'crop-carrot-3'],
		ready: 'crop-carrot-4',
		scale: 1.6,
		lift: 0.16
	},
	pumpkin: {
		growing: ['crop-pumpkin-1', 'crop-pumpkin-2', 'crop-pumpkin-3'],
		ready: 'crop-pumpkin-4',
		scale: 0.85,
		lift: 0
	}
};
