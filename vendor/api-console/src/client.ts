// One way to call the API: a simulation of the Java project running in the page, written in
// TypeScript with the same routes and rules. Nothing leaves the browser. Every call is reported to
// whoever shows the requests.

export type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface ApiRequest {
	method: Method;
	/** Path with the query string, e.g. `/api/v1/bookings?date=2026-12-21`. */
	path: string;
	token?: string | undefined;
	body?: unknown;
	/** Extra request headers, such as `Idempotency-Key`. */
	headers?: Record<string, string> | undefined;
	/** Which service answers, for projects with more than one (order-service, payment-service). */
	service?: string | undefined;
}

export interface ApiResponse {
	status: number;
	body: unknown;
	headers: Record<string, string>;
}

export type Simulation = (request: ApiRequest) => Promise<ApiResponse>;

export interface Exchange {
	id: number;
	request: ApiRequest;
	response: ApiResponse | null;
	/** The simulation itself broke, so there is no response at all. */
	failure: string | null;
	ms: number;
	/** Several requests sent together, shown as one entry. */
	group?: { label: string; count: number; statuses: Record<number, number> };
	/** A server-sent event that arrived on an open stream, not a request. */
	event?: { name: string; data: unknown };
}

/** An error answer. `code` is the API's stable error code when it sends one. */
export class ApiFailure extends Error {
	readonly code: string | null;
	readonly detail: string | null;

	constructor(
		readonly status: number,
		readonly body: unknown,
	) {
		const fields = (typeof body === 'object' && body !== null ? body : {}) as Record<
			string,
			unknown
		>;
		const code = typeof fields.code === 'string' ? fields.code : null;
		const detail =
			typeof fields.detail === 'string'
				? fields.detail
				: typeof fields.error === 'string'
					? fields.error
					: null;
		super(detail ?? (status === 0 ? 'A simulação falhou' : `HTTP ${String(status)}`));
		this.code = code;
		this.detail = detail;
	}
}

export interface ClientOptions {
	simulate: Simulation;
}

export type Client = ReturnType<typeof createClient>;

export function createClient({ simulate }: ClientOptions) {
	const listeners = new Set<(exchange: Exchange) => void>();
	let counter = 0;

	function report(exchange: Omit<Exchange, 'id'>): void {
		const entry = { ...exchange, id: ++counter };
		for (const listener of listeners) listener(entry);
	}

	async function send(
		request: ApiRequest,
	): Promise<{ response: ApiResponse | null; failure: string | null; ms: number }> {
		const started = performance.now();
		try {
			const response = await simulate(request);
			return { response, failure: null, ms: Math.round(performance.now() - started) };
		} catch (error) {
			const failure = error instanceof Error ? error.message : String(error);
			return { response: null, failure, ms: Math.round(performance.now() - started) };
		}
	}

	/** Sends one request, logs it, and returns the whole response or throws an ApiFailure. */
	async function exchange(request: ApiRequest): Promise<ApiResponse> {
		const { response, failure, ms } = await send(request);
		report({ request, response, failure, ms });
		if (!response) throw new ApiFailure(0, null);
		if (response.status >= 400) throw new ApiFailure(response.status, response.body);
		return response;
	}

	return {
		report,
		exchange,
		onExchange(listener: (exchange: Exchange) => void): void {
			listeners.add(listener);
		},
		/** Sends one request, logs it, and returns the body or throws an ApiFailure. */
		async call<T>(
			method: Method,
			path: string,
			options: Omit<ApiRequest, 'method' | 'path'> = {},
		): Promise<T> {
			const response = await exchange({ method, path, ...options });
			return response.body as T;
		},
		/** Sends many requests at once and logs them as one entry. */
		async callTogether(label: string, requests: ApiRequest[]): Promise<(ApiResponse | null)[]> {
			const started = performance.now();
			const results = await Promise.all(requests.map((request) => send(request)));
			const statuses: Record<number, number> = {};
			for (const { response } of results) {
				const status = response?.status ?? 0;
				statuses[status] = (statuses[status] ?? 0) + 1;
			}
			const sample = results.find((r) => r.response && r.response.status >= 400) ?? results[0];
			report({
				request: requests[0] ?? { method: 'POST', path: '' },
				response: sample?.response ?? null,
				failure: sample?.failure ?? null,
				ms: Math.round(performance.now() - started),
				group: { label, count: requests.length, statuses },
			});
			return results.map((r) => r.response);
		},
	};
}

/** A random id in the format the Java side uses (UUID v4). */
export function uuid(): string {
	return crypto.randomUUID();
}
