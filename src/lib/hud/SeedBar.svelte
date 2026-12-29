<script lang="ts">
	import { crops } from '#lib/content/crops.ts';
	import Icon from '#lib/hud/Icon.svelte';
	import { messages } from '#lib/messages/en.ts';
	import { session } from '#lib/session/session.svelte.ts';
</script>

{#if session.status === 'playing'}
	<div class="bar" role="group" aria-label={messages.seedBar}>
		{#each crops as crop (crop.id)}
			<button
				type="button"
				aria-pressed={session.selectedCropId === crop.id}
				onclick={() => session.selectCrop(crop.id)}
			>
				<span class="icon"><Icon id={crop.id} size="2rem" /></span>
				<span class="name">{messages.cropName(crop.id)}</span>
				<span class="time">{messages.duration(crop.growMs)}</span>
			</button>
		{/each}
	</div>
{/if}

<style>
	.bar {
		position: fixed;
		z-index: 10;
		bottom: calc(env(safe-area-inset-bottom) + 0.5rem);
		left: 50%;
		transform: translateX(-50%);
		display: flex;
		gap: 0.25rem;
		box-sizing: border-box;
		max-width: calc(100vw - env(safe-area-inset-left) - env(safe-area-inset-right) - 1rem);
		padding: 0.3rem;
		border-radius: var(--radius-bar);
		background: var(--sheet);
		box-shadow: var(--shadow-bar);
	}

	button {
		display: grid;
		grid-template-columns: auto auto;
		align-items: center;
		justify-content: center;
		column-gap: 0.4rem;
		min-width: 5.75rem;
		min-height: 3rem;
		padding: 0.3rem 0.7rem;
		border: 0.125rem solid transparent;
		border-radius: var(--radius-card);
		background: transparent;
		color: var(--ink);
		font:
			600 0.9375rem/1.2 ui-rounded,
			'SF Pro Rounded',
			system-ui,
			sans-serif;
		text-align: left;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
		transition:
			background-color 120ms ease,
			border-color 120ms ease;
	}

	button[aria-pressed='true'] {
		border-color: var(--ink);
		background: var(--selected);
	}

	button:focus-visible {
		outline: 0.1875rem solid var(--ink);
		outline-offset: 0.125rem;
	}

	.icon {
		grid-row: span 2;
	}

	.name {
		white-space: nowrap;
	}

	.time {
		font-family: var(--font-display);
		font-size: 0.75rem;
		font-weight: 500;
		opacity: 0.75;
		white-space: nowrap;
	}

	@media (prefers-reduced-motion: reduce) {
		button {
			transition: none;
		}
	}
</style>
