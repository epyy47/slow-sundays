<script lang="ts">
	import { items } from '#lib/content/items.ts';
	import { pets } from '#lib/content/pets.ts';
	import { cooldownRemaining, petStatus } from '#lib/core/pets.ts';
	import Sheet from '#lib/hud/Sheet.svelte';
	import SheetRow from '#lib/hud/SheetRow.svelte';
	import { messages } from '#lib/messages/en.ts';
	import { session } from '#lib/session/session.svelte.ts';

	interface Props {
		open: boolean;
		onclose: () => void;
		petId?: string;
	}

	let { open, onclose, petId = pets[0].id }: Props = $props();

	const uid = $props.id();
	const levelId = `${uid}-level`;

	// --- Pet ---

	const definition = $derived(pets.find((pet) => pet.id === petId));
	const pet = $derived(
		session.state && Object.hasOwn(session.state.pets, petId) ? session.state.pets[petId] : null
	);
	const status = $derived(pet && definition ? petStatus(pet, definition, session.gameTime) : null);

	// --- Rows ---

	const strokeWait = $derived(pet ? cooldownRemaining(pet, 'stroke', session.gameTime) : 0);
	const rows = $derived.by(() => {
		const inventory = session.state?.inventory;
		if (!pet || !inventory) return [];
		return items
			.filter((item) => (inventory[item.id] ?? 0) >= 1)
			.map((item) => ({
				itemId: item.id,
				name: messages.itemName(item.id),
				quantity: inventory[item.id],
				wait: cooldownRemaining(pet, item.kind, session.gameTime)
			}));
	});
</script>

<Sheet {open} {onclose} title={messages.petName(petId)}>
	{#if status}
		<!-- Bond -->
		<div class="status">
			<span id={levelId} class="level">{messages.pet.bondLevel(status.bondLevel)}</span>
			<span class={['mood', { happy: status.happy }]}>
				{status.happy ? messages.pet.happy : messages.pet.calm}
			</span>
			<div
				class="bar"
				role="progressbar"
				aria-labelledby={levelId}
				aria-valuemin="0"
				aria-valuemax="100"
				aria-valuenow={Math.round(status.bondProgress * 100)}
			>
				<div class="fill" style:width="{status.bondProgress * 100}%"></div>
			</div>
		</div>

		<!-- Actions -->
		<ul>
			<SheetRow
				label={messages.pet.stroke}
				action={strokeWait > 0 ? messages.pet.wait(strokeWait) : messages.pet.stroke}
				disabled={strokeWait > 0}
				onaction={() => session.send({ type: 'stroke', petId })}
			/>
			{#each rows as row (row.itemId)}
				<SheetRow
					label={messages.pet.stock(row.name, row.quantity)}
					action={row.wait > 0 ? messages.pet.wait(row.wait) : messages.pet.give(row.name)}
					disabled={row.wait > 0}
					onaction={() => session.send({ type: 'give', petId, itemId: row.itemId })}
				/>
			{/each}
		</ul>
		{#if rows.length === 0}
			<p>{messages.pet.empty}</p>
		{/if}
	{/if}
</Sheet>

<style>
	.status {
		display: grid;
		grid-template-columns: 1fr auto;
		align-items: center;
		gap: 0.5rem 0.75rem;
		margin-top: 0.75rem;
	}

	.level {
		font-weight: 700;
	}

	.mood {
		padding: 0.15rem 0.7rem;
		border-radius: 999px;
		background: #f3dfbd;
		font-size: 0.875rem;
		font-weight: 700;
	}

	.mood.happy {
		background: #f5b93a;
	}

	.bar {
		grid-column: 1 / -1;
		height: 0.75rem;
		overflow: hidden;
		border-radius: 999px;
		background: #f3dfbd;
		box-shadow: inset 0 0 0 0.0625rem rgb(74 53 36 / 20%);
	}

	.fill {
		height: 100%;
		border-radius: 999px;
		background: #e8587a;
		transition: width 200ms ease-out;
	}

	@media (prefers-reduced-motion: reduce) {
		.fill {
			transition: none;
		}
	}
</style>
