<script lang="ts">
	import { onMount } from 'svelte';
	import CoinCounter from '#lib/hud/CoinCounter.svelte';
	import DebugOverlay from '#lib/hud/DebugOverlay.svelte';
	import MuteButton from '#lib/hud/MuteButton.svelte';
	import PetButton from '#lib/hud/PetButton.svelte';
	import PetSheet from '#lib/hud/PetSheet.svelte';
	import SaveWarning from '#lib/hud/SaveWarning.svelte';
	import SeedBar from '#lib/hud/SeedBar.svelte';
	import SellSheet from '#lib/hud/SellSheet.svelte';
	import ShopSheet from '#lib/hud/ShopSheet.svelte';
	import Splash from '#lib/hud/Splash.svelte';
	import UpdateNotice from '#lib/hud/UpdateNotice.svelte';
	import { messages } from '#lib/messages/en.ts';
	import { parseFlags } from '#lib/quality/flags.ts';
	import { REDUCED_MOTION_QUERY } from '#lib/quality/motion.ts';
	import { quality } from '#lib/quality/quality.svelte.ts';
	import Scene from '#lib/scene/Scene.svelte';
	import { session } from '#lib/session/session.svelte.ts';

	let sellOpen = $state(false);
	let shopOpen = $state(false);
	let petOpen = $state(false);

	onMount(() => {
		const flags = parseFlags(window.location.search);
		quality.configure(flags);
		const reducedMotion = window.matchMedia(REDUCED_MOTION_QUERY);
		const onmotion = () => quality.setReducedMotion(reducedMotion.matches);
		onmotion();
		reducedMotion.addEventListener('change', onmotion);
		const stop = session.start({ sandbox: flags.tour });
		return () => {
			reducedMotion.removeEventListener('change', onmotion);
			stop();
		};
	});
</script>

<svelte:head>
	<title>{messages.title}</title>
	<meta name="description" content={messages.description} />
</svelte:head>

<main>
	<Scene onstall={() => (sellOpen = true)} onshop={() => (shopOpen = true)} />
</main>

{#if quality.debug}
	<DebugOverlay />
{/if}

<CoinCounter />
<MuteButton />
<PetButton onopen={() => (petOpen = true)} />
<SaveWarning />
<SeedBar />
<SellSheet open={sellOpen} onclose={() => (sellOpen = false)} />
<ShopSheet open={shopOpen} onclose={() => (shopOpen = false)} />
<PetSheet open={petOpen} onclose={() => (petOpen = false)} />
<Splash />
<UpdateNotice />

<style>
	:global(html, body) {
		height: 100%;
		margin: 0;
		overflow: hidden;
		overscroll-behavior: none;
		background: var(--water);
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
