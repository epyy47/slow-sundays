<script lang="ts">
	import { pets } from '#lib/content/pets.ts';
	import StatusBarTint from '#lib/hud/StatusBarTint.svelte';
	import { messages } from '#lib/messages/en.ts';
	import { hideAndSeek } from '#lib/session/seek.svelte.ts';
	import { session } from '#lib/session/session.svelte.ts';

	const name = messages.petName(pets[0].id);

	const shut = $derived(hideAndSeek.phase === 'counting');
	const text = $derived.by(() => {
		if (hideAndSeek.phase === 'choosing') return messages.seek.choosing(name);
		if (hideAndSeek.phase === 'sought') return messages.seek.sought(name);
		if (hideAndSeek.phase === 'seeking') {
			const { wrong } = hideAndSeek;
			return wrong === null ? messages.seek.seeking(name) : messages.seek.wrong(wrong);
		}
		if (hideAndSeek.phase === 'found') {
			if (hideAndSeek.hider === 'player') return messages.seek.caught(name);
			return hideAndSeek.gaveUp ? messages.seek.gaveUp(name) : messages.seek.found(name);
		}
		return null;
	});

	// The one thing to do besides tapping the room.
	const action = $derived.by(() => {
		switch (hideAndSeek.phase) {
			case 'choosing':
				return { label: messages.seek.stop, run: hideAndSeek.stop };
			case 'sought':
				return { label: messages.seek.wiggle, run: hideAndSeek.wiggle };
			case 'seeking':
				return { label: messages.seek.call, run: hideAndSeek.call };
			case 'found':
				return {
					label: hideAndSeek.hider === 'player' ? messages.seek.catNext : messages.seek.playerNext,
					run: hideAndSeek.start
				};
			default:
				return null;
		}
	});
</script>

{#if session.status === 'playing'}
	<!-- Start -->
	{#if !hideAndSeek.busy}
		<button
			type="button"
			class="start"
			aria-label={messages.seek.start(name)}
			onclick={hideAndSeek.start}
		>
			<svg viewBox="0 0 32 32" aria-hidden="true">
				<path class="fur" d="M9 17V7.5l4.2 3.2h5.6L23 7.5V17z" />
				<circle cx="13.2" cy="14" r="1.3" />
				<circle cx="18.8" cy="14" r="1.3" />
				<path class="card" d="M6 17h20v9.5H6z" />
				<path class="flap" d="M6 17l-3 4h9l2-4zM26 17l3 4h-9l-2-4z" />
			</svg>
		</button>
	{/if}

	<!-- The player's eyelids -->
	<div class={['lids', { shut }]} aria-hidden="true">
		<div class="lid upper"></div>
		<div class="lid lower"></div>
		{#key hideAndSeek.count}
			<span class="count">{hideAndSeek.count}</span>
		{/key}
	</div>

	{#if shut}
		<StatusBarTint color="var(--ink)" layer={15} />
	{/if}

	<!-- What is going on -->
	<div class="talk">
		<div role="status" aria-live="polite">
			{#if text !== null}
				<p>{text}</p>
			{/if}
		</div>
		{#if action !== null}
			<button type="button" class="action" onclick={action.run}>{action.label}</button>
		{/if}
	</div>
{/if}

<style>
	button {
		border: 0;
		color: var(--ink);
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	button:focus-visible {
		outline: 0.1875rem solid var(--ink);
		outline-offset: 0.125rem;
	}

	/* --- Start --- */
	.start {
		position: fixed;
		z-index: 10;
		top: calc(env(safe-area-inset-top) + 6.5rem);
		right: calc(env(safe-area-inset-right) + 0.5rem);
		display: flex;
		align-items: center;
		justify-content: center;
		width: 2.75rem;
		height: 2.75rem;
		padding: 0;
		border-radius: var(--radius-round);
		background: var(--sheet);
		box-shadow: var(--shadow-float);
	}

	svg {
		width: 2rem;
		height: 2rem;
		fill: var(--ink);
	}

	.fur {
		fill: var(--cat-fur);
		stroke: var(--cat-fur);
		stroke-width: 1.5;
		stroke-linejoin: round;
	}

	.card {
		fill: var(--soil);
	}

	.flap {
		fill: var(--sand);
	}

	/* --- Eyelids --- */
	.lids {
		--blink: 550ms;

		position: fixed;
		z-index: 15;
		inset: 0;
		overflow: hidden;
		visibility: hidden;
		transition: visibility 0s var(--blink);
	}

	.lids.shut {
		visibility: visible;
		transition-delay: 0s;
	}

	.lid {
		position: absolute;
		left: -20%;
		width: 140%;
		height: 62%;
		background: var(--ink);
		transition: transform var(--blink) ease-in-out;
	}

	.upper {
		top: 0;
		border-radius: 0 0 50% 50% / 0 0 18% 18%;
		transform: translateY(-101%);
	}

	.lower {
		bottom: 0;
		border-radius: 50% 50% 0 0 / 18% 18% 0 0;
		transform: translateY(101%);
	}

	.shut .lid {
		transform: none;
	}

	.count {
		position: absolute;
		inset: 0;
		display: grid;
		place-content: center;
		color: var(--sheet);
		font: 700 6rem/1 var(--font-display);
		animation: pop 260ms ease-out;
	}

	@keyframes pop {
		from {
			opacity: 0;
			transform: scale(0.6);
		}
	}

	/* --- Talk --- */
	.talk {
		position: fixed;
		z-index: 10;
		right: 0;
		bottom: calc(env(safe-area-inset-bottom) + 1.5rem);
		left: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.75rem;
		font-family: var(--font-display);
		font-weight: 700;
		pointer-events: none;
	}

	p {
		margin: 0;
		padding: 0.6rem 1.25rem;
		border-radius: var(--radius-pill);
		background: var(--sheet);
		color: var(--ink);
		box-shadow: var(--shadow-float);
		max-width: calc(100vw - 4rem);
		box-sizing: border-box;
		font-size: 1.125rem;
		text-align: center;
		text-wrap: balance;
	}

	.action {
		min-height: 2.75rem;
		padding: 0.5rem 1.5rem;
		border-radius: var(--radius-pill);
		background: var(--button);
		box-shadow: var(--shadow-button-edge);
		font: 700 1rem var(--font-display);
		pointer-events: auto;
	}

	/* On a wide screen the room fills the middle, so the talk moves to the corner. */
	@media (min-aspect-ratio: 1) {
		.talk {
			right: auto;
			left: calc(env(safe-area-inset-left) + 1.5rem);
			align-items: flex-start;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.lid {
			opacity: 0;
			transform: none;
			transition: opacity var(--blink);
		}

		.shut .lid {
			opacity: 1;
		}

		.count {
			animation: none;
		}
	}
</style>
