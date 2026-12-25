<script lang="ts">
	import { T } from '@threlte/core';
	import { palette } from './palette.ts';
</script>

<T.HemisphereLight args={[palette.sky, palette.ground, 1.6]} />

<T.DirectionalLight
	position={[10, 18, 6]}
	color={palette.sun}
	intensity={2.2}
	castShadow
	shadow.mapSize.width={1024}
	shadow.mapSize.height={1024}
	shadow.camera.left={-12}
	shadow.camera.right={12}
	shadow.camera.top={12}
	shadow.camera.bottom={-12}
	shadow.camera.near={1}
	shadow.camera.far={45}
	shadow.normalBias={0.04}
/>
