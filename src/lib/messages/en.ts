const cropNames: Record<string, string> = {
	radish: 'Radish',
	carrot: 'Carrot',
	pumpkin: 'Pumpkin'
};

const itemNames: Record<string, string> = {
	kibble: 'Kibble',
	'fish-treat': 'Fish treat',
	'yarn-ball': 'Yarn ball'
};

const petNames: Record<string, string> = {
	cat: 'Cat'
};

function duration(ms: number): string {
	const totalSeconds = Math.ceil(Math.max(0, ms) / 1000);
	const hours = Math.floor(totalSeconds / 3600);
	const minutes = Math.floor((totalSeconds % 3600) / 60);
	const seconds = totalSeconds % 60;
	if (hours > 0) return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
	if (minutes > 0) return seconds > 0 ? `${minutes}m ${seconds}s` : `${minutes}m`;
	return `${seconds}s`;
}

export const messages = {
	title: 'Slow Sundays',
	description: 'A cozy farm game about crops, coins and pets.',
	fps: (value: number) => `${value} fps`,
	duration,
	cropName: (cropId: string) => cropNames[cropId] ?? cropId,
	itemName: (itemId: string) => itemNames[itemId] ?? itemId,
	petName: (petId: string) => petNames[petId] ?? petId,
	coins: (value: number) => `${value} coins`,
	close: 'Close',
	seedBar: 'Seeds',
	sell: {
		title: 'Market stall',
		empty: 'Nothing to sell yet. Harvest a crop first.',
		stock: (name: string, quantity: number) => `${name} × ${quantity}`,
		sellAll: (value: number) => `Sell all for ${value}`
	},
	shop: {
		title: 'Pet shop',
		buy: (price: number) => `Buy for ${price}`,
		owned: 'Owned',
		stock: (quantity: number) => `You have ${quantity}`
	},
	pet: {
		open: (name: string) => `Visit ${name}`,
		bondLevel: (level: number) => `Bond level ${level}`,
		happy: 'Happy',
		calm: 'Calm',
		stroke: 'Stroke',
		give: (name: string) => `Give ${name}`,
		stock: (name: string, quantity: number) => `${name} × ${quantity}`,
		wait: (ms: number) => `Ready in ${duration(ms)}`,
		empty: 'Nothing to give yet. Visit the pet shop.'
	},
	update: {
		title: 'Update needed',
		body: 'This farm was saved by a newer version of the game. Reload to get the update.',
		reload: 'Reload'
	},
	saveWarning: 'Progress cannot be saved in this browser window.',
	sound: {
		label: 'Sound'
	}
};
