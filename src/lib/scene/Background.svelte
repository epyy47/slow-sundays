<script lang="ts">
	import { T } from '@threlte/core';
	import { Color } from 'three';

	let { color }: { color: string } = $props();

	// Passed as an instance: Threlte does not recognise the minified Color class in a build, so
	// `T.Color` leaves the background white there.
	const background = $derived(new Color(color));
</script>

<T is={background} attach="background" />
