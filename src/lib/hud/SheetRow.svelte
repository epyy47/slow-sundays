<script lang="ts">
	interface Props {
		label: string;
		detail?: string;
		colour?: string;
		action?: string;
		note?: string;
		disabled?: boolean;
		onaction?: () => void;
	}

	let { label, detail, colour, action, note, disabled = false, onaction }: Props = $props();
</script>

<li>
	{#if colour}
		<span class="dot" style:background={colour} aria-hidden="true"></span>
	{/if}
	<span class="text">
		<span>{label}</span>
		{#if detail}
			<span class="detail">{detail}</span>
		{/if}
	</span>
	{#if note}
		<span class="note">{note}</span>
	{:else if action}
		<button type="button" {disabled} onclick={onaction}>{action}</button>
	{/if}
</li>

<style>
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

	.dot {
		flex: none;
		width: 1.1rem;
		height: 1.1rem;
		border-radius: 50%;
		box-shadow: inset 0 0 0 0.125rem rgb(74 53 36 / 25%);
	}

	.text {
		display: grid;
		flex: 1;
		min-width: 0;
	}

	.detail {
		font-size: 0.8125rem;
		font-weight: 500;
		opacity: 0.8;
	}

	button,
	.note {
		box-sizing: border-box;
		flex: none;
		min-width: 2.75rem;
		min-height: 2.75rem;
		padding: 0.4rem 1rem;
		font-weight: 700;
	}

	.note {
		display: flex;
		align-items: center;
	}

	button {
		border: 0;
		border-radius: 999px;
		background: #f5b93a;
		color: #4a3524;
		box-shadow: 0 0.15rem 0 #d9962a;
		font: inherit;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	button:disabled {
		background: #f3dfbd;
		box-shadow: none;
		opacity: 0.8;
		cursor: default;
	}

	button:focus-visible {
		outline: 0.1875rem solid #4a3524;
		outline-offset: 0.125rem;
	}
</style>
