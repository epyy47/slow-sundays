<script lang="ts">
	import { T } from '@threlte/core';
	import { RoundedBoxGeometry } from '@threlte/extras';
	import { Color, Euler, Matrix4, Quaternion, Vector3, type InstancedMesh } from 'three';
	import { pathStones } from '#lib/content/dressing.ts';
	import type { GridDefinition } from '#lib/content/island.ts';
	import { tileToWorld } from '#lib/core/grid.ts';
	import { palette } from './palette.ts';
	import Water from './Water.svelte';

	let { grid }: { grid: GridDefinition } = $props();

	const TILE_HEIGHT = 0.1;
	const CHECKER_CONTRAST = 0.28;
	const SHORE_WIDTH = 3;

	// --- Path ---
	const STONE_WIDTH = 0.62;
	const STONE_HEIGHT = 0.08;
	const STONE_DEPTH = 0.44;
	const STONE_RADIUS = 0.04;
	const STONE_Y = 0.005;

	const width = $derived(grid.columns * grid.tileSize);
	const depth = $derived(grid.rows * grid.tileSize);
	const tileCount = $derived(grid.columns * grid.rows);

	function placeTiles(mesh: InstancedMesh) {
		const matrix = new Matrix4();
		const light = new Color(palette.grassLight);
		const dark = light.clone().lerp(new Color(palette.grassDark), CHECKER_CONTRAST);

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

	function placeStones(mesh: InstancedMesh) {
		const matrix = new Matrix4();
		const position = new Vector3();
		const quaternion = new Quaternion();
		const euler = new Euler();
		const scale = new Vector3();

		pathStones.forEach((stone, index) => {
			const { x, z } = tileToWorld(grid, stone);
			position.set(x, STONE_Y, z);
			quaternion.setFromEuler(euler.set(0, stone.turn, 0));
			scale.set(stone.scale * grid.tileSize, 1, stone.scale * grid.tileSize);
			mesh.setMatrixAt(index, matrix.compose(position, quaternion, scale));
		});

		mesh.instanceMatrix.needsUpdate = true;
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

<!-- Path -->
{#key tileCount}
	<T.InstancedMesh
		args={[undefined, undefined, pathStones.length]}
		receiveShadow
		oncreate={placeStones}
	>
		<RoundedBoxGeometry args={[STONE_WIDTH, STONE_HEIGHT, STONE_DEPTH]} radius={STONE_RADIUS} />
		<T.MeshLambertMaterial color={palette.path} />
	</T.InstancedMesh>
{/key}

<!-- Soil -->
<T.Mesh position.y={-0.65} castShadow receiveShadow>
	<RoundedBoxGeometry args={[width + 0.5, 1.2, depth + 0.5]} radius={0.3} />
	<T.MeshLambertMaterial color={palette.soil} />
</T.Mesh>

<!-- Sand -->
<T.Mesh position.y={-1.15} receiveShadow>
	<RoundedBoxGeometry args={[width + SHORE_WIDTH, 0.6, depth + SHORE_WIDTH]} radius={0.3} />
	<T.MeshLambertMaterial color={palette.sand} />
</T.Mesh>

<!-- Water -->
<Water width={width + SHORE_WIDTH} depth={depth + SHORE_WIDTH} />
