import { describe, expect, it } from 'vitest';
import { crops } from '#lib/content/crops.ts';
import { items } from '#lib/content/items.ts';
import { pets } from '#lib/content/pets.ts';
import { furniture } from '#lib/content/room.ts';
import { plots } from '#lib/content/plots.ts';
import { applyCommand, type Command } from '#lib/core/commands.ts';
import { plotStatus } from '#lib/core/plots.ts';
import { TOUR_PLOTS } from '#lib/quality/tour.ts';
import { createSandboxState } from './sandbox.ts';

const NOW = 1_000_000;
const content = { crops, furniture, items, pets };

describe('createSandboxState', () => {
	it('has a plot for each tour step', () => {
		expect(plots).toHaveLength(TOUR_PLOTS);
	});

	it('starts with a ripe crop on every plot', () => {
		const state = createSandboxState({ plots, pets }, crops, NOW);
		for (const plot of plots) {
			const planted = state.plots[plot.id];
			const crop = crops.find((entry) => entry.id === planted?.cropId);
			expect(crop).toBeDefined();
			if (crop) expect(plotStatus(planted, crop, state.clock.gameTime).status).toBe('ready');
		}
	});

	it('lets the tour harvest, sell, buy food and feed the pet', () => {
		let state = createSandboxState({ plots, pets }, crops, NOW);
		const send = (command: Command) => {
			const result = applyCommand(state, command, NOW, content);
			expect(result.ok).toBe(true);
			state = result.state;
		};
		for (const plot of plots) send({ type: 'harvest', plotId: plot.id });
		for (const crop of crops) {
			send({ type: 'sell', cropId: crop.id, quantity: state.inventory[crop.id] });
		}
		const food = items.find((item) => item.kind === 'food');
		expect(food).toBeDefined();
		if (!food) return;
		send({ type: 'buy', itemId: food.id, quantity: 1 });
		send({ type: 'give', petId: pets[0].id, itemId: food.id });
	});
});
