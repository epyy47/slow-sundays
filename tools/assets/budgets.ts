// --- Budgets ---

export const BUDGETS = {
	modelBytes: 150_000,
	modelTriangles: 5_000,
	totalBytes: 2_000_000
} as const;

export interface ModelStats {
	id: string;
	bytes: number;
	triangles: number;
}

// --- Check ---

export function checkBudgets(models: ModelStats[], totalBytes: number): string[] {
	const violations: string[] = [];
	for (const model of models) {
		if (model.bytes > BUDGETS.modelBytes) {
			violations.push(`${model.id}: ${model.bytes} bytes is over the ${BUDGETS.modelBytes} limit`);
		}
		if (model.triangles > BUDGETS.modelTriangles) {
			violations.push(
				`${model.id}: ${model.triangles} triangles is over the ${BUDGETS.modelTriangles} limit`
			);
		}
	}
	if (totalBytes > BUDGETS.totalBytes) {
		violations.push(
			`static/assets: ${totalBytes} bytes is over the ${BUDGETS.totalBytes} total limit`
		);
	}
	return violations;
}
