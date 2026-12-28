<script lang="ts">
	import { T } from '@threlte/core';
	import { useGltf, useMeshopt } from '@threlte/extras';
	import { Mesh, MeshLambertMaterial, type Material, type Texture } from 'three';
	import { models, type ModelId } from '#lib/assets/manifest.ts';

	let {
		id,
		atlas,
		x = 0,
		z = 0,
		scale = 1,
		turn = 0
	}: {
		id: ModelId;
		atlas: Texture;
		x?: number;
		z?: number;
		scale?: number;
		turn?: number;
	} = $props();

	const entry = $derived(models[id]);
	const meshoptDecoder = useMeshopt();
	const gltf = $derived(useGltf(`/${entry.path}`, { meshoptDecoder }));

	function lambert(source: Material): MeshLambertMaterial {
		const colour = 'color' in source ? (source.color as MeshLambertMaterial['color']) : undefined;
		return entry.usesAtlas
			? new MeshLambertMaterial({ map: atlas })
			: new MeshLambertMaterial({ color: colour, side: source.side });
	}

	function prepare(root: { traverse: (visit: (node: unknown) => void) => void }) {
		root.traverse((node) => {
			if (!(node instanceof Mesh)) return;
			node.castShadow = true;
			node.receiveShadow = true;
			const material = node.material as Material | Material[];
			node.material = Array.isArray(material) ? material.map(lambert) : lambert(material);
		});
	}
</script>

{#if $gltf}
	<T.Group position.x={x} position.z={z} rotation.y={turn} {scale}>
		<T is={$gltf.scene} oncreate={prepare} />
	</T.Group>
{/if}
