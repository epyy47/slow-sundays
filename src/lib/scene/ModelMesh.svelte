<script lang="ts">
	import { T } from '@threlte/core';
	import { useGltf, useMeshopt } from '@threlte/extras';
	import { Mesh, Quaternion, Vector3, type BufferGeometry, type Object3D } from 'three';
	import { models, type ModelId } from '#lib/assets/manifest.ts';
	import { atlasMaterial } from './atlas.ts';

	interface Part {
		geometry: BufferGeometry;
		position: Vector3;
		quaternion: Quaternion;
		scale: Vector3;
	}

	let {
		id,
		castShadow = false,
		receiveShadow = false
	}: { id: ModelId; castShadow?: boolean; receiveShadow?: boolean } = $props();

	const meshoptDecoder = useMeshopt();
	const gltf = $derived(useGltf(`/${models[id].path}`, { meshoptDecoder }));

	function collect(root: Object3D): Part[] {
		const found: Part[] = [];
		root.updateWorldMatrix(true, true);
		root.traverse((node) => {
			if (!(node instanceof Mesh)) return;
			const part: Part = {
				geometry: node.geometry as BufferGeometry,
				position: new Vector3(),
				quaternion: new Quaternion(),
				scale: new Vector3()
			};
			node.matrixWorld.decompose(part.position, part.quaternion, part.scale);
			found.push(part);
		});
		return found;
	}

	const parts = $derived($gltf ? collect($gltf.scene) : []);
</script>

{#each parts as part, index (index)}
	<T.Mesh
		geometry={part.geometry}
		material={atlasMaterial}
		position={[part.position.x, part.position.y, part.position.z]}
		quaternion={[part.quaternion.x, part.quaternion.y, part.quaternion.z, part.quaternion.w]}
		scale={[part.scale.x, part.scale.y, part.scale.z]}
		{castShadow}
		{receiveShadow}
		dispose={false}
	/>
{/each}
