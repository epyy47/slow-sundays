<script lang="ts">
	import { useThrelte } from '@threlte/core';
	import { useTexture } from '@threlte/extras';
	import { ATLAS_PATH } from '#lib/assets/manifest.ts';
	import { atlasMaterial } from './atlas.ts';

	const { invalidate } = useThrelte();

	const atlas = useTexture(`/${ATLAS_PATH}`, {
		transform: (texture) => {
			texture.flipY = false;
			return texture;
		}
	});

	$effect(() => {
		if (!$atlas) return;
		atlasMaterial.map = $atlas;
		atlasMaterial.needsUpdate = true;
		invalidate();
	});
</script>
