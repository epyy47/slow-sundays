export interface GridDefinition {
	columns: number;
	rows: number;
	tileSize: number;
}

export interface Tile {
	column: number;
	row: number;
}

export interface GroundPoint {
	x: number;
	z: number;
}

export interface GroundBounds {
	minX: number;
	maxX: number;
	minZ: number;
	maxZ: number;
}

export function tileToWorld(grid: GridDefinition, tile: Tile): GroundPoint {
	return {
		x: (tile.column - (grid.columns - 1) / 2) * grid.tileSize,
		z: (tile.row - (grid.rows - 1) / 2) * grid.tileSize
	};
}

export function gridBounds(grid: GridDefinition): GroundBounds {
	const halfWidth = (grid.columns * grid.tileSize) / 2;
	const halfDepth = (grid.rows * grid.tileSize) / 2;
	return { minX: -halfWidth, maxX: halfWidth, minZ: -halfDepth, maxZ: halfDepth };
}
