const MAX_PENDING = 4;
const NS_PER_MS = 1_000_000;

interface TimerExtension {
	TIME_ELAPSED_EXT: number;
	GPU_DISJOINT_EXT: number;
}

export interface GpuTimer {
	begin: () => void;
	end: () => void;
	poll: () => number | null;
	dispose: () => void;
}

export function createGpuTimer(
	gl: WebGLRenderingContext | WebGL2RenderingContext
): GpuTimer | null {
	if (typeof WebGL2RenderingContext === 'undefined') return null;
	if (!(gl instanceof WebGL2RenderingContext)) return null;
	const extension = gl.getExtension(
		'EXT_disjoint_timer_query_webgl2'
	) as unknown as TimerExtension | null;
	if (extension === null) return null;

	const pending: WebGLQuery[] = [];
	let active: WebGLQuery | null = null;
	let latest: number | null = null;

	return {
		begin() {
			if (active !== null || pending.length >= MAX_PENDING) return;
			active = gl.createQuery();
			gl.beginQuery(extension.TIME_ELAPSED_EXT, active);
		},
		end() {
			if (active === null) return;
			gl.endQuery(extension.TIME_ELAPSED_EXT);
			pending.push(active);
			active = null;
		},
		poll() {
			while (pending.length > 0) {
				const query = pending[0];
				if (gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE) !== true) break;
				const disjoint = gl.getParameter(extension.GPU_DISJOINT_EXT) === true;
				if (!disjoint) latest = Number(gl.getQueryParameter(query, gl.QUERY_RESULT)) / NS_PER_MS;
				gl.deleteQuery(query);
				pending.shift();
			}
			return latest;
		},
		dispose() {
			if (active !== null) {
				gl.endQuery(extension.TIME_ELAPSED_EXT);
				gl.deleteQuery(active);
				active = null;
			}
			for (const query of pending) gl.deleteQuery(query);
			pending.length = 0;
		}
	};
}
