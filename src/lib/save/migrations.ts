export type Migration = (data: Record<string, unknown>) => Record<string, unknown>;

const addPets: Migration = (data) => ({
	...data,
	state: { ...(data.state as object), pets: {} }
});

// The farm is gone. The cat, her bond and the gifts for her stay.
const CROPS = ['radish', 'carrot', 'pumpkin'];

const dropFarm: Migration = (data) => {
	const { clock, inventory, pets } = data.state as Record<string, unknown>;
	const gifts = Object.entries(inventory as object).filter(([id]) => !CROPS.includes(id));
	return { ...data, state: { clock, inventory: Object.fromEntries(gifts), pets } };
};

export const migrations: Migration[] = [addPets, dropFarm];
