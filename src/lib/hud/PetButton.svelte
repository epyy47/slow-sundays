<script lang="ts">
	import { pets } from '#lib/content/pets.ts';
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
		<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
			<ellipse cx="5.5" cy="11" rx="2" ry="2.6" />
			<ellipse cx="9.5" cy="6.5" rx="2" ry="2.7" />
			<ellipse cx="14.5" cy="6.5" rx="2" ry="2.7" />
			<ellipse cx="18.5" cy="11" rx="2" ry="2.6" />
			<path
				d="M12 12c-3 0-5.5 2.6-5.5 5.2 0 1.8 1.4 2.8 3 2.8 1 0 1.7-.4 2.5-.4s1.5.4 2.5.4c1.6 0 3-1 3-2.8 0-2.6-2.5-5.2-5.5-5.2z"
			/>
		</svg>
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
		border-radius: 50%;
		background: #fff6e6;
		color: #4a3524;
		box-shadow: 0 0.2rem 0.6rem rgb(74 53 36 / 22%);
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	button:focus-visible {
		outline: 0.1875rem solid #4a3524;
		outline-offset: 0.125rem;
	}

	svg {
		width: 1.5rem;
		height: 1.5rem;
	}

	.level {
		position: absolute;
		right: -0.2rem;
		bottom: -0.2rem;
		box-sizing: border-box;
		min-width: 1.25rem;
		height: 1.25rem;
		padding: 0 0.3rem;
		border-radius: 999px;
		background: #4a3524;
		color: #fff6e6;
		font:
			700 0.75rem/1.25rem ui-rounded,
			'SF Pro Rounded',
			system-ui,
			sans-serif;
		font-variant-numeric: tabular-nums;
		text-align: center;
	}
</style>
