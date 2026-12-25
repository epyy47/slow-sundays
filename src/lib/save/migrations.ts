export type Migration = (data: Record<string, unknown>) => Record<string, unknown>;

export const migrations: Migration[] = [];
