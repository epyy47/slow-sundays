<script lang="ts">
	import { icons } from '#lib/content/icons.ts';

	let { id, size = '1.75rem' }: { id: string; size?: string } = $props();
</script>

{#if icons[id]}
	<img src="/{icons[id]}" alt="" style:width={size} style:height={size} draggable="false" />
{/if}

<style>
	img {
		display: block;
		flex: none;
		user-select: none;
		-webkit-user-drag: none;
	}
</style>
