<script lang="ts">
	import { messages } from '#lib/messages/en.ts';
	import { session } from '#lib/session/session.svelte.ts';
</script>

{#if session.status === 'playing'}
	<button
		type="button"
		aria-label={messages.sound.label}
		aria-pressed={!session.muted}
		onclick={session.toggleMute}
	>
		<svg
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
			aria-hidden="true"
		>
			<path d="M4 9.5h3l4.5-4v13l-4.5-4H4z" fill="currentColor" />
			{#if session.muted}
				<path d="M15.5 9.5l5 5m0-5l-5 5" />
			{:else}
				<path d="M15 9.5a3.5 3.5 0 0 1 0 5" />
				<path d="M17.5 6.5a7.5 7.5 0 0 1 0 11" />
			{/if}
		</svg>
	</button>
{/if}

<style>
	button {
		position: fixed;
		z-index: 10;
		top: calc(env(safe-area-inset-top) + 0.5rem);
		left: calc(env(safe-area-inset-left) + 0.5rem);
		display: flex;
		align-items: center;
		justify-content: center;
		width: 2.75rem;
		height: 2.75rem;
		padding: 0;
		border: 0;
		border-radius: var(--radius-round);
		background: var(--sheet);
		color: var(--ink);
		box-shadow: var(--shadow-float);
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	button:focus-visible {
		outline: 0.1875rem solid var(--ink);
		outline-offset: 0.125rem;
	}

	svg {
		width: 1.5rem;
		height: 1.5rem;
	}
</style>
