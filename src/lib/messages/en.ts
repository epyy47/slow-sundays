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
	cat: 'Sundae'
};

const wrongGuesses: Record<string, string> = {
	box: 'Not in the box!',
	tunnel: 'Not in the tunnel!',
	tower: 'Not in the cat house!',
	sofa: 'Not under the sofa!',
	tree: 'Not in the tree!',
	bowl: 'Only cat food here!',
	yarn: 'Too small to hide a cat!'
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
	description: 'A cozy little home for one very fluffy cat.',
	debug: {
		fps: (fps: number, hz: number | null) => `${fps} fps / ${hz ?? '?'} Hz`,
		cpu: (ms: number | null, passes: number) => {
			if (ms === null) return 'cpu n/a';
			const total = `cpu ${ms.toFixed(1)} ms`;
			return passes > 1 ? `${total} (${(ms / passes).toFixed(1)} per pass)` : total;
		},
		gpu: (ms: number | null) => (ms === null ? 'gpu n/a' : `gpu ${ms.toFixed(1)} ms`),
		draws: (calls: number, triangles: number) => `${calls} calls / ${triangles} tris per pass`,
		shadowMaps: (count: number, size: number) =>
			count === 0 ? 'shadow maps 0' : `shadow maps ${count} @ ${size}`,
		tier: (tier: string, forced: boolean) => (forced ? `tier ${tier} (forced)` : `tier ${tier}`),
		pixelRatio: (used: number, device: number) => `dpr ${used} of ${device}`,
		load: (passes: number, best: number | null, searching: boolean) => {
			const held = best === null ? '?' : `${best}`;
			return `load ×${passes} / best held ×${held}${searching ? ' (searching)' : ''}`;
		},
		download: (megabytes: number | null) =>
			megabytes === null ? 'download n/a' : `download ${megabytes.toFixed(2)} MB`,
		tour: (
			phase: string,
			result: { held: boolean; lateShare: number; cpuMeanMs: number; cpuPeakMs: number } | null
		) => {
			if (result === null) return `tour ${phase}`;
			const late = (result.lateShare * 100).toFixed(1);
			const cpu = `cpu mean ${result.cpuMeanMs.toFixed(1)} / peak ${result.cpuPeakMs.toFixed(1)} ms`;
			return `tour ${phase}: ${result.held ? 'held' : 'not held'}, ${late}% late, ${cpu}`;
		}
	},
	duration,
	cropName: (cropId: string) => cropNames[cropId] ?? cropId,
	itemName: (itemId: string) => itemNames[itemId] ?? itemId,
	petName: (petId: string) => petNames[petId] ?? petId,
	coins: (value: number) => `${value} coins`,
	close: 'Close',
	loading: 'Loading…',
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
		empty: 'Tap the bowl, yarn, sofa, tower, box or tunnel, or tap the floor for the laser.'
	},
	seek: {
		start: (name: string) => `Play hide-and-seek with ${name}`,
		choosing: (name: string) => `${name} is not peeking. Tap a place to hide!`,
		stop: 'Not now',
		sought: (name: string) => `${name} is looking for you…`,
		wiggle: 'Wiggle your fingers',
		caught: (name: string) => `${name} found you!`,
		catNext: 'Now she hides',
		playerNext: 'Now you hide',
		seeking: (name: string) => `Where is ${name}?`,
		wrong: (placeId: string) => wrongGuesses[placeId] ?? 'Not there!',
		call: 'Call her',
		found: (name: string) => `You found ${name}!`,
		gaveUp: (name: string) => `${name} came out to find you!`
	},
	update: {
		title: 'Update needed',
		body: 'This game was saved by a newer version of the game. Reload to get the update.',
		reload: 'Reload'
	},
	saveWarning: 'Progress cannot be saved in this browser window.',
	sound: {
		label: 'Sound'
	}
};
