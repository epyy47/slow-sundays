export type PersistenceResult = 'granted' | 'denied' | 'unsupported';

export interface PersistentStorage {
	persisted?: () => Promise<boolean>;
	persist?: () => Promise<boolean>;
}

export async function requestPersistence(
	storage: PersistentStorage | undefined
): Promise<PersistenceResult> {
	if (!storage?.persist) return 'unsupported';
	try {
		if (storage.persisted && (await storage.persisted())) return 'granted';
		return (await storage.persist()) ? 'granted' : 'denied';
	} catch {
		return 'denied';
	}
}
