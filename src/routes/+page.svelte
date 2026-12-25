<script lang="ts">
	import { onMount } from 'svelte';
	import FpsCounter from '#lib/hud/FpsCounter.svelte';
	import { messages } from '#lib/messages/en.ts';
	import Scene from '#lib/scene/Scene.svelte';

	let showFps = $state(false);

	onMount(() => {
		showFps = new URLSearchParams(window.location.search).has('fps');
	});
</script>

<svelte:head>
	<title>{messages.title}</title>
	<meta name="description" content={messages.description} />
</svelte:head>

<main>
	<Scene />
</main>

{#if showFps}
	<FpsCounter />
{/if}

<style>
	:global(html, body) {
		height: 100%;
		margin: 0;
		overflow: hidden;
		overscroll-behavior: none;
		background: #8fd3dc;
	}

	main {
		position: fixed;
		inset: 0;
		touch-action: none;
		user-select: none;
		-webkit-user-select: none;
		-webkit-touch-callout: none;
	}
</style>
