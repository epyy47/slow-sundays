<script lang="ts">
	import Icon from '#lib/hud/Icon.svelte';
	import { messages } from '#lib/messages/en.ts';
	import { session } from '#lib/session/session.svelte.ts';
</script>

{#if session.status === 'playing' && session.state}
	<output aria-label={messages.coins(session.state.coins)}>
		<Icon id="coin" size="1.4rem" />
		<span aria-hidden="true">{session.state.coins}</span>
	</output>
{/if}

<style>
	output {
		position: fixed;
		z-index: 10;
		top: calc(env(safe-area-inset-top) + 0.5rem);
		right: calc(env(safe-area-inset-right) + 0.5rem);
		display: flex;
		align-items: center;
		gap: 0.4rem;
		padding: 0.3rem 0.8rem 0.3rem 0.4rem;
		border-radius: var(--radius-pill);
		background: var(--sheet);
		color: var(--ink);
		box-shadow: var(--shadow-float);
		font: 700 1rem/1.4 var(--font-display);
		font-variant-numeric: tabular-nums;
		pointer-events: none;
	}
</style>
