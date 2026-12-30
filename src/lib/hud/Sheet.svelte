<script lang="ts">
	import type { Snippet } from 'svelte';
	import StatusBarTint from '#lib/hud/StatusBarTint.svelte';
	import { messages } from '#lib/messages/en.ts';

	interface Props {
		open: boolean;
		onclose: () => void;
		title: string;
		children: Snippet;
	}

	let { open, onclose, title, children }: Props = $props();

	const uid = $props.id();
	const titleId = `${uid}-title`;

	function focusSheet(node: HTMLElement) {
		node.focus();
	}

	function onkeydown(event: KeyboardEvent) {
		if (open && event.key === 'Escape') onclose();
	}
</script>

<svelte:window {onkeydown} />

{#if open}
	<button type="button" class="backdrop" tabindex="-1" aria-label={messages.close} onclick={onclose}
	></button>
	<!-- The water colour under the backdrop -->
	<StatusBarTint color="color-mix(in srgb, var(--ink) 45%, var(--water))" layer={20} />
	<div
		class="sheet"
		{@attach focusSheet}
		role="dialog"
		aria-modal="true"
		aria-labelledby={titleId}
		tabindex="-1"
	>
		<header>
			<h2 id={titleId}>{title}</h2>
			<button type="button" class="close" aria-label={messages.close} onclick={onclose}>
				<svg
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="3"
					stroke-linecap="round"
					aria-hidden="true"
				>
					<path d="M7 7l10 10M17 7L7 17" />
				</svg>
			</button>
		</header>
		{@render children()}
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
		background: color-mix(in srgb, var(--ink) 45%, transparent);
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
		border-radius: var(--radius-sheet) var(--radius-sheet) 0 0;
		background: var(--sheet);
		color: var(--ink);
		box-shadow: var(--shadow-sheet);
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
		font-family: var(--font-display);
		font-size: 1.25rem;
		font-weight: 700;
	}

	/* --- Content --- */

	.sheet :global(p) {
		margin: 1rem 0 0.5rem;
	}

	.sheet :global(ul) {
		display: grid;
		gap: 0.5rem;
		margin: 0.75rem 0 0;
		padding: 0;
		list-style: none;
	}

	.close {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 2.75rem;
		height: 2.75rem;
		padding: 0;
		border: 0;
		border-radius: var(--radius-round);
		background: var(--track);
		color: var(--ink);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.close svg {
		width: 1.25rem;
		height: 1.25rem;
	}

	.close:focus-visible {
		outline: 0.1875rem solid var(--ink);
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
