<script lang="ts">
	import { pets } from '#lib/content/pets.ts';
	import Icon from '#lib/hud/Icon.svelte';
	import { petStatus } from '#lib/core/pets.ts';
	import { messages } from '#lib/messages/en.ts';
	import { session } from '#lib/session/session.svelte.ts';

	interface Props {
		onopen: () => void;
	}

	let { onopen }: Props = $props();

	const definition = pets[0];

	const level = $derived.by(() => {
		const state = session.state;
		if (!state || !Object.hasOwn(state.pets, definition.id)) return null;
		return petStatus(state.pets[definition.id], definition, session.gameTime).bondLevel;
	});
</script>

{#if session.status === 'playing'}
	<button
		type="button"
		aria-label={messages.pet.open(messages.petName(definition.id))}
		onclick={onopen}
	>
		<Icon id={definition.id} size="2.1rem" />
		{#if level !== null}
			<span class="level" aria-hidden="true">{level}</span>
		{/if}
	</button>
{/if}

<style>
	button {
		position: fixed;
		z-index: 10;
		top: calc(env(safe-area-inset-top) + 3.1rem);
		right: calc(env(safe-area-inset-right) + 0.5rem);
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

	.level {
		position: absolute;
		right: -0.2rem;
		bottom: -0.2rem;
		box-sizing: border-box;
		min-width: 1.25rem;
		height: 1.25rem;
		padding: 0 0.3rem;
		border-radius: var(--radius-pill);
		background: var(--ink);
		color: var(--sheet);
		font: 700 0.75rem/1.25rem var(--font-display);
		font-variant-numeric: tabular-nums;
		text-align: center;
	}
</style>
