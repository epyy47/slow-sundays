<script lang="ts">
	import { interactivity } from '@threlte/extras';
	import Plots from './Plots.svelte';
	import Stall from './Stall.svelte';

	let { onstall }: { onstall: () => void } = $props();

	const CLICK_DISTANCE_PX = 8;

	interactivity({ clickDistanceThreshold: CLICK_DISTANCE_PX });
</script>

<Plots />
<Stall {onstall} />
