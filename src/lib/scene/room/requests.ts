export type RoomRequest =
	{ type: 'furniture'; id: string } | { type: 'laser'; x: number; z: number };

type Listener = (request: RoomRequest) => void;

const listeners = new Set<Listener>();

export function requestRoom(request: RoomRequest): void {
	for (const listener of listeners) listener(request);
}

export function onRoomRequest(listener: Listener): () => void {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}
