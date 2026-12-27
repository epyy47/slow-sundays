export type Migration = (data: Record<string, unknown>) => Record<string, unknown>;

const addPets: Migration = (data) => ({
	...data,
	state: { ...(data.state as object), pets: {} }
});

export const migrations: Migration[] = [addPets];
