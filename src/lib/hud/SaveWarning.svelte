<script lang="ts">
	import { messages } from '#lib/messages/en.ts';
	import { session } from '#lib/session/session.svelte.ts';
</script>

<div role="status">
	{#if session.saveFailed}
		<p>{messages.saveWarning}</p>
	{/if}
</div>

<style>
	div {
		position: fixed;
		z-index: 10;
		top: calc(env(safe-area-inset-top) + 3.25rem);
		left: calc(env(safe-area-inset-left) + 0.5rem);
		right: calc(env(safe-area-inset-right) + 0.5rem);
		display: flex;
		justify-content: center;
		pointer-events: none;
	}

	p {
		margin: 0;
		padding: 0.35rem 0.9rem;
		border-radius: 999px;
		background: #fff6e6;
		color: #4a3524;
		box-shadow: 0 0.2rem 0.6rem rgb(74 53 36 / 22%);
		font:
			600 0.8125rem/1.4 ui-rounded,
			'SF Pro Rounded',
			system-ui,
			sans-serif;
		text-align: center;
	}
</style>
