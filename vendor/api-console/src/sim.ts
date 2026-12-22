// Building blocks for the in-page simulations: an error that becomes the API's error body, a
// little network latency, and JSON answers. Each app writes its own routes and rules.
import type { ApiRequest, ApiResponse, Simulation } from './client';

/** Thrown by a simulated route; the wrapper turns it into the real API's error body. */
export class SimError extends Error {
	constructor(
		readonly status: number,
		readonly code: string | null,
		message: string,
	) {
		super(message);
	}
}

const titles: Record<number, string> = {
	400: 'Bad Request',
	401: 'Unauthorized',
	403: 'Forbidden',
	404: 'Not Found',
	409: 'Conflict',
	422: 'Unprocessable Content',
	429: 'Too Many Requests',
	502: 'Bad Gateway',
};

export function pause(min: number, max: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, min + Math.random() * (max - min)));
}

export function json(
	status: number,
	body: unknown,
	headers: Record<string, string> = {},
): ApiResponse {
	return { status, body, headers };
}

/** Path without the query string, and its query as URLSearchParams. */
export function parts(request: ApiRequest): { path: string; query: URLSearchParams } {
	const url = new URL(request.path, 'http://sim');
	return { path: url.pathname, query: url.searchParams };
}

/**
 * Wraps the routes with latency and the API's error format: RFC 9457 Problem Details with a
 * `code` ("problem"), or the `{ "error": "..." }` map some projects use ("error-map").
 */
export function simulation(
	route: (request: ApiRequest) => ApiResponse | Promise<ApiResponse>,
	format: 'problem' | 'error-map' = 'problem',
): Simulation {
	return async (request) => {
		await pause(40, 140);
		try {
			return await route(request);
		} catch (error) {
			if (!(error instanceof SimError)) throw error;
			if (format === 'error-map') return json(error.status, { error: error.message });
			return json(
				error.status,
				{
					type: 'about:blank',
					title: titles[error.status] ?? 'Error',
					status: error.status,
					detail: error.message,
					instance: request.path.split('?')[0],
					...(error.code ? { code: error.code } : {}),
				},
				{ 'Content-Type': 'application/problem+json' },
			);
		}
	};
}
