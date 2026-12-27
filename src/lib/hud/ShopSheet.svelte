<script lang="ts">
	import { itemColours } from '#lib/content/itemColours.ts';
	import { items } from '#lib/content/items.ts';
	import Sheet from '#lib/hud/Sheet.svelte';
	import SheetRow from '#lib/hud/SheetRow.svelte';
	import { messages } from '#lib/messages/en.ts';
	import { session } from '#lib/session/session.svelte.ts';

	interface Props {
		open: boolean;
		onclose: () => void;
	}

	let { open, onclose }: Props = $props();

	// --- Rows ---

	const coins = $derived(session.state?.coins ?? 0);
	const rows = $derived(
		items.map((item) => {
			const quantity = session.state?.inventory[item.id] ?? 0;
			return {
				item,
				detail: item.consumable && quantity > 0 ? messages.shop.stock(quantity) : undefined,
				owned: !item.consumable && quantity >= 1
			};
		})
	);
</script>

<Sheet {open} {onclose} title={messages.shop.title}>
	<ul>
		{#each rows as row (row.item.id)}
			<SheetRow
				label={messages.itemName(row.item.id)}
				detail={row.detail}
				colour={itemColours[row.item.id]}
				action={messages.shop.buy(row.item.price)}
				note={row.owned ? messages.shop.owned : undefined}
				disabled={coins < row.item.price}
				onaction={() => session.send({ type: 'buy', itemId: row.item.id, quantity: 1 })}
			/>
		{/each}
	</ul>
</Sheet>
