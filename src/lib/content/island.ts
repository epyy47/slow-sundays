export interface GridDefinition {
	columns: number;
	rows: number;
	tileSize: number;
}

export const island: GridDefinition = {
	columns: 12,
	rows: 12,
	tileSize: 1
};
