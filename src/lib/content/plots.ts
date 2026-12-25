export interface PlotDefinition {
	id: string;
	tile: { column: number; row: number };
}

export const plots: PlotDefinition[] = [
	{ id: 'plot-1', tile: { column: 4, row: 5 } },
	{ id: 'plot-2', tile: { column: 5, row: 5 } },
	{ id: 'plot-3', tile: { column: 6, row: 5 } },
	{ id: 'plot-4', tile: { column: 4, row: 6 } },
	{ id: 'plot-5', tile: { column: 5, row: 6 } },
	{ id: 'plot-6', tile: { column: 6, row: 6 } }
];
