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
		background: #8fd3dc;
		color: #4a3524;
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
		border-radius: 1.5rem;
		background: #fff6e6;
		box-shadow: 0 0.4rem 1.4rem rgb(74 53 36 / 25%);
		text-align: center;
	}

	h2 {
		margin: 0;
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
		border-radius: 999px;
		background: #f5b93a;
		box-shadow: 0 0.15rem 0 #d9962a;
		color: #4a3524;
		font: inherit;
		font-weight: 700;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	button:focus-visible {
		outline: 0.1875rem solid #4a3524;
		outline-offset: 0.125rem;
	}
</style>
