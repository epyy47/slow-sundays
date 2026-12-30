<script lang="ts">
	import '#lib/assets/tokens.css';
	import '#lib/assets/fonts.css';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link
		rel="preload"
		href="/fonts/fredoka-latin.woff2"
		as="font"
		type="font/woff2"
		crossorigin="anonymous"
	/>
</svelte:head>

{@render children()}
