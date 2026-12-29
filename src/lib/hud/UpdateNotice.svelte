<script lang="ts">
	import { messages } from '#lib/messages/en.ts';
	import { session } from '#lib/session/session.svelte.ts';
</script>

{#if session.status === 'newer'}
	<div
		class="overlay"
		role="alertdialog"
		aria-modal="true"
		aria-labelledby="update-notice-title"
		aria-describedby="update-notice-body"
	>
		<div class="card">
			<h2 id="update-notice-title">{messages.update.title}</h2>
			<p id="update-notice-body">{messages.update.body}</p>
			<button type="button" onclick={() => window.location.reload()}>
				{messages.update.reload}
			</button>
		</div>
	</div>
{/if}

<style>
	.overlay {
		position: fixed;
		z-index: 30;
		inset: 0;
		display: grid;
		place-items: center;
		box-sizing: border-box;
		padding: calc(env(safe-area-inset-top) + 1rem) calc(env(safe-area-inset-right) + 1rem)
			calc(env(safe-area-inset-bottom) + 1rem) calc(env(safe-area-inset-left) + 1rem);
		background: var(--water);
		color: var(--ink);
		font:
			500 1rem/1.5 ui-rounded,
			'SF Pro Rounded',
			system-ui,
			sans-serif;
	}

	.card {
		box-sizing: border-box;
		width: min(100%, 22rem);
		padding: 1.5rem;
		border-radius: var(--radius-sheet);
		background: var(--sheet);
		box-shadow: var(--shadow-card);
		text-align: center;
	}

	h2 {
		margin: 0;
		font-family: var(--font-display);
		font-size: 1.375rem;
		font-weight: 700;
	}

	p {
		margin: 0.5rem 0 1.25rem;
	}

	button {
		min-width: 8rem;
		min-height: 3rem;
		padding: 0.5rem 1.5rem;
		border: 0;
		border-radius: var(--radius-pill);
		background: var(--button);
		box-shadow: var(--shadow-button-edge);
		color: var(--ink);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	button:focus-visible {
		outline: 0.1875rem solid var(--ink);
		outline-offset: 0.125rem;
	}
</style>
