<script lang="ts">
	import { messages } from '#lib/messages/en.ts';
	import { session } from '#lib/session/session.svelte.ts';
</script>

{#if session.status === 'playing' && session.state}
	<output aria-label={messages.coins(session.state.coins)}>
		<span class="coin" aria-hidden="true"></span>
		<span aria-hidden="true">{session.state.coins}</span>
	</output>
{/if}

<style>
	output {
		position: fixed;
		z-index: 10;
		top: calc(env(safe-area-inset-top) + 0.5rem);
		right: calc(env(safe-area-inset-right) + 0.5rem);
		display: flex;
		align-items: center;
		gap: 0.4rem;
		padding: 0.35rem 0.8rem 0.35rem 0.5rem;
		border-radius: 999px;
		background: #fff6e6;
		color: #4a3524;
		box-shadow: 0 0.2rem 0.6rem rgb(74 53 36 / 22%);
		font:
			700 1rem/1.4 ui-rounded,
			'SF Pro Rounded',
			system-ui,
			sans-serif;
		font-variant-numeric: tabular-nums;
		pointer-events: none;
	}

	.coin {
		width: 1rem;
		height: 1rem;
		border-radius: 50%;
		background: #f5b93a;
		box-shadow: inset 0 0 0 0.15rem #d9962a;
	}
</style>
