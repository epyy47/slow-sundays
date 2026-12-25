<script lang="ts">
	import { crops } from '#lib/content/crops.ts';
	import { stockRows } from '#lib/core/inventory.ts';
	import { messages } from '#lib/messages/en.ts';
	import { session } from '#lib/session/session.svelte.ts';

	interface Props {
		open: boolean;
		onclose: () => void;
	}

	let { open, onclose }: Props = $props();

	const rows = $derived(session.state ? stockRows(session.state.inventory, crops) : []);

	function focusSheet(node: HTMLElement) {
		node.focus();
	}

	function onkeydown(event: KeyboardEvent) {
		if (open && event.key === 'Escape') onclose();
	}
</script>

<svelte:window {onkeydown} />

{#if open}
	<button
		type="button"
		class="backdrop"
		tabindex="-1"
		aria-label={messages.sell.close}
		onclick={onclose}
	></button>
	<div
		class="sheet"
		{@attach focusSheet}
		role="dialog"
		aria-modal="true"
		aria-labelledby="sell-sheet-title"
		tabindex="-1"
	>
		<header>
			<h2 id="sell-sheet-title">{messages.sell.title}</h2>
			<button type="button" class="close" onclick={onclose}>{messages.sell.close}</button>
		</header>
		{#if rows.length === 0}
			<p>{messages.sell.empty}</p>
		{:else}
			<ul>
				{#each rows as row (row.cropId)}
					<li>
						<span>{messages.sell.stock(messages.cropName(row.cropId), row.quantity)}</span>
						<button
							type="button"
							class="sell"
							onclick={() =>
								session.send({ type: 'sell', cropId: row.cropId, quantity: row.quantity })}
						>
							{messages.sell.sellAll(row.value)}
						</button>
					</li>
				{/each}
			</ul>
		{/if}
	</div>
{/if}

<style>
	.backdrop {
		position: fixed;
		z-index: 20;
		inset: 0;
		width: 100%;
		height: 100%;
		padding: 0;
		border: 0;
		background: rgb(74 53 36 / 45%);
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
		animation: fade 160ms ease-out;
	}

	.sheet {
		position: fixed;
		z-index: 21;
		bottom: 0;
		left: 50%;
		transform: translateX(-50%);
		box-sizing: border-box;
		width: min(100%, 30rem);
		max-height: 80dvh;
		overflow-y: auto;
		padding: 1rem calc(env(safe-area-inset-right) + 1rem) calc(env(safe-area-inset-bottom) + 1rem)
			calc(env(safe-area-inset-left) + 1rem);
		border-radius: 1.5rem 1.5rem 0 0;
		background: #fff6e6;
		color: #4a3524;
		box-shadow: 0 -0.25rem 1.2rem rgb(74 53 36 / 30%);
		font:
			500 1rem/1.4 ui-rounded,
			'SF Pro Rounded',
			system-ui,
			sans-serif;
		outline: none;
		animation: rise 200ms ease-out;
	}

	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
	}

	h2 {
		margin: 0;
		font-size: 1.25rem;
		font-weight: 700;
	}

	p {
		margin: 1rem 0 0.5rem;
	}

	ul {
		display: grid;
		gap: 0.5rem;
		margin: 0.75rem 0 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		padding: 0.4rem 0.4rem 0.4rem 0.9rem;
		border-radius: 1.1rem;
		background: #ffecc9;
		font-weight: 600;
	}

	.sheet button {
		min-width: 2.75rem;
		min-height: 2.75rem;
		padding: 0.4rem 1rem;
		border: 0;
		border-radius: 999px;
		color: #4a3524;
		font: inherit;
		font-weight: 700;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.close {
		background: #f3dfbd;
	}

	.sell {
		background: #f5b93a;
		box-shadow: 0 0.15rem 0 #d9962a;
	}

	.sheet button:focus-visible {
		outline: 0.1875rem solid #4a3524;
		outline-offset: 0.125rem;
	}

	@keyframes fade {
		from {
			opacity: 0;
		}
	}

	@keyframes rise {
		from {
			transform: translate(-50%, 100%);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.backdrop,
		.sheet {
			animation: none;
		}
	}
</style>
