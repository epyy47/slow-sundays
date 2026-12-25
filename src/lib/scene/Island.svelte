<script lang="ts">
	import { T } from '@threlte/core';
	import { RoundedBoxGeometry } from '@threlte/extras';
	import { Color, Matrix4, type InstancedMesh } from 'three';
	import type { GridDefinition } from '#lib/content/island.ts';
	import { tileToWorld } from '#lib/core/grid.ts';
	import { palette } from './palette.ts';

	let { grid }: { grid: GridDefinition } = $props();

	const TILE_HEIGHT = 0.1;

	const width = $derived(grid.columns * grid.tileSize);
	const depth = $derived(grid.rows * grid.tileSize);
	const tileCount = $derived(grid.columns * grid.rows);

	function placeTiles(mesh: InstancedMesh) {
		const matrix = new Matrix4();
		const light = new Color(palette.grassLight);
		const dark = new Color(palette.grassDark);

		for (let row = 0; row < grid.rows; row++) {
			for (let column = 0; column < grid.columns; column++) {
				const index = row * grid.columns + column;
				const { x, z } = tileToWorld(grid, { column, row });
				mesh.setMatrixAt(index, matrix.makeTranslation(x, -TILE_HEIGHT / 2, z));
				mesh.setColorAt(index, (row + column) % 2 === 0 ? light : dark);
			}
		}

		mesh.instanceMatrix.needsUpdate = true;
		if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
		mesh.computeBoundingSphere();
	}
</script>

<!-- Grass tiles -->
{#key tileCount}
	<T.InstancedMesh args={[undefined, undefined, tileCount]} receiveShadow oncreate={placeTiles}>
		<T.BoxGeometry args={[grid.tileSize, TILE_HEIGHT, grid.tileSize]} />
		<T.MeshLambertMaterial />
	</T.InstancedMesh>
{/key}

<!-- Soil -->
<T.Mesh position.y={-0.65} castShadow receiveShadow>
	<RoundedBoxGeometry args={[width + 0.5, 1.2, depth + 0.5]} radius={0.3} />
	<T.MeshLambertMaterial color={palette.soil} />
</T.Mesh>

<!-- Sand -->
<T.Mesh position.y={-1.15} receiveShadow>
	<RoundedBoxGeometry args={[width + 3, 0.6, depth + 3]} radius={0.3} />
	<T.MeshLambertMaterial color={palette.sand} />
</T.Mesh>

<!-- Water -->
<T.Mesh position.y={-1.1} rotation.x={-Math.PI / 2}>
	<T.CircleGeometry args={[200, 48]} />
	<T.MeshBasicMaterial color={palette.water} />
</T.Mesh>
