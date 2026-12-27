<script lang="ts">
	import { onMount } from 'svelte';
	import CoinCounter from '#lib/hud/CoinCounter.svelte';
	import FpsCounter from '#lib/hud/FpsCounter.svelte';
	import MuteButton from '#lib/hud/MuteButton.svelte';
	import PetButton from '#lib/hud/PetButton.svelte';
	import PetSheet from '#lib/hud/PetSheet.svelte';
	import SaveWarning from '#lib/hud/SaveWarning.svelte';
	import SeedBar from '#lib/hud/SeedBar.svelte';
	import SellSheet from '#lib/hud/SellSheet.svelte';
	import ShopSheet from '#lib/hud/ShopSheet.svelte';
	import UpdateNotice from '#lib/hud/UpdateNotice.svelte';
	import { messages } from '#lib/messages/en.ts';
	import Scene from '#lib/scene/Scene.svelte';
	import { session } from '#lib/session/session.svelte.ts';

	let showFps = $state(false);
	let sellOpen = $state(false);
	let shopOpen = $state(false);
	let petOpen = $state(false);

	onMount(() => {
		showFps = new URLSearchParams(window.location.search).has('fps');
		const stop = session.start();
		return () => stop();
	});
</script>

<svelte:head>
	<title>{messages.title}</title>
	<meta name="description" content={messages.description} />
</svelte:head>

<main>
	<Scene onstall={() => (sellOpen = true)} onshop={() => (shopOpen = true)} />
</main>

{#if showFps}
	<FpsCounter />
{/if}

<CoinCounter />
<MuteButton />
<PetButton onopen={() => (petOpen = true)} />
<SaveWarning />
<SeedBar />
<SellSheet open={sellOpen} onclose={() => (sellOpen = false)} />
<ShopSheet open={shopOpen} onclose={() => (shopOpen = false)} />
<PetSheet open={petOpen} onclose={() => (petOpen = false)} />
<UpdateNotice />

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
