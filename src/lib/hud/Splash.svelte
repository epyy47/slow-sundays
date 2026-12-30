<script lang="ts">
	import { useProgress } from '@threlte/extras';
	import Icon from '#lib/hud/Icon.svelte';
	import StatusBarTint from '#lib/hud/StatusBarTint.svelte';
	import { messages } from '#lib/messages/en.ts';
	import { session } from '#lib/session/session.svelte.ts';

	const SETTLE_MS = 300;

	const { active, finishedOnce } = useProgress();

	let ready = $state(false);
	let gone = $state(false);

	const settled = $derived(session.status === 'playing' && $finishedOnce && !$active);

	// --- Settle ---
	$effect(() => {
		if (ready || !settled) return;
		const timer = setTimeout(() => {
			ready = true;
		}, SETTLE_MS);
		return () => clearTimeout(timer);
	});
</script>

{#if !gone && session.status !== 'newer'}
	<div
		class={['splash', { ready }]}
		role="status"
		aria-live="polite"
		ontransitionend={() => (gone = true)}
	>
		<Icon id="cat" size="6rem" />
		<h1>{messages.title}</h1>
		<p>{messages.loading}</p>
		<StatusBarTint color="var(--page)" layer={1} />
	</div>
{/if}

<style>
	.splash {
		position: fixed;
		z-index: 25;
		inset: 0;
		display: grid;
		place-content: center;
		justify-items: center;
		gap: 0.5rem;
		background: var(--page);
		color: var(--ink);
		font-family: var(--font-display);
		transition: opacity 400ms ease;
	}

	.splash.ready {
		opacity: 0;
		pointer-events: none;
	}

	h1 {
		margin: 0.5rem 0 0;
		font-size: 1.75rem;
		font-weight: 700;
	}

	p {
		margin: 0;
		font-size: 1rem;
		font-weight: 500;
		opacity: 0.75;
	}

	@media (prefers-reduced-motion: reduce) {
		.splash {
			transition-duration: 120ms;
		}
	}
</style>
