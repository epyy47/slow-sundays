<script lang="ts">
	import { interactivity } from '@threlte/extras';
	import Cat from './Cat.svelte';
	import Plots from './Plots.svelte';
	import Shop from './Shop.svelte';
	import Stall from './Stall.svelte';

	let { onstall, onshop }: { onstall: () => void; onshop: () => void } = $props();

	const CLICK_DISTANCE_PX = 8;

	interactivity({ clickDistanceThreshold: CLICK_DISTANCE_PX });
</script>

<Plots />
<Stall {onstall} />
<Shop {onshop} />
<Cat />
