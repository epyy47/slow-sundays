<script lang="ts">
	import { crops } from '#lib/content/crops.ts';
	import { stockRows } from '#lib/core/inventory.ts';
	import Sheet from '#lib/hud/Sheet.svelte';
	import SheetRow from '#lib/hud/SheetRow.svelte';
	import { messages } from '#lib/messages/en.ts';
	import { session } from '#lib/session/session.svelte.ts';

	interface Props {
		open: boolean;
		onclose: () => void;
	}

	let { open, onclose }: Props = $props();

	const rows = $derived(session.state ? stockRows(session.state.inventory, crops) : []);
</script>

<Sheet {open} {onclose} title={messages.sell.title}>
	{#if rows.length === 0}
		<p>{messages.sell.empty}</p>
	{:else}
		<ul>
			{#each rows as row (row.cropId)}
				<SheetRow
					label={messages.sell.stock(messages.cropName(row.cropId), row.quantity)}
					icon={row.cropId}
					action={messages.sell.sellAll(row.value)}
					onaction={() =>
						session.send({ type: 'sell', cropId: row.cropId, quantity: row.quantity })}
				/>
			{/each}
		</ul>
	{/if}
</Sheet>
