<script lang="ts">
	import Icon from '#lib/hud/Icon.svelte';

	interface Props {
		label: string;
		icon?: string;
		action?: string;
		disabled?: boolean;
		onaction?: () => void;
	}

	let { label, icon, action, disabled = false, onaction }: Props = $props();
</script>

<li>
	{#if icon}
		<Icon id={icon} />
	{/if}
	<span class="text">{label}</span>
	{#if action}
		<button type="button" {disabled} onclick={onaction}>{action}</button>
	{/if}
</li>

<style>
	li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		padding: 0.4rem 0.4rem 0.4rem 0.7rem;
		border-radius: var(--radius-card);
		background: var(--row);
		font-weight: 600;
	}

	.text {
		flex: 1;
		min-width: 0;
	}

	button {
		box-sizing: border-box;
		flex: none;
		min-width: 2.75rem;
		min-height: 2.75rem;
		padding: 0.4rem 1rem;
		border: 0;
		border-radius: var(--radius-pill);
		background: var(--button);
		color: var(--ink);
		box-shadow: var(--shadow-button-edge);
		font: inherit;
		font-family: var(--font-display);
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	button:disabled {
		background: var(--track);
		box-shadow: none;
		opacity: 0.8;
		cursor: default;
	}

	button:focus-visible {
		outline: 0.1875rem solid var(--ink);
		outline-offset: 0.125rem;
	}
</style>
