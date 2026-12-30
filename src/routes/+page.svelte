<script lang="ts">
	import { onMount } from 'svelte';
	import DebugOverlay from '#lib/hud/DebugOverlay.svelte';
	import MuteButton from '#lib/hud/MuteButton.svelte';
	import PetButton from '#lib/hud/PetButton.svelte';
	import PetSheet from '#lib/hud/PetSheet.svelte';
	import HideAndSeek from '#lib/hud/HideAndSeek.svelte';
	import SaveWarning from '#lib/hud/SaveWarning.svelte';
	import Splash from '#lib/hud/Splash.svelte';
	import StatusBarTint from '#lib/hud/StatusBarTint.svelte';
	import UpdateNotice from '#lib/hud/UpdateNotice.svelte';
	import { messages } from '#lib/messages/en.ts';
	import { parseFlags } from '#lib/quality/flags.ts';
	import { REDUCED_MOTION_QUERY } from '#lib/quality/motion.ts';
	import { quality } from '#lib/quality/quality.svelte.ts';
	import Scene from '#lib/scene/Scene.svelte';
	import { hideAndSeek } from '#lib/session/seek.svelte.ts';
	import { session } from '#lib/session/session.svelte.ts';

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
	<Scene />
</main>

{#if quality.debug}
	<DebugOverlay />
{/if}

<StatusBarTint color="var(--water)" layer={1} />
<MuteButton />
{#if !hideAndSeek.busy}
	<PetButton onopen={() => (petOpen = true)} />
{/if}
<HideAndSeek />
<SaveWarning />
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
