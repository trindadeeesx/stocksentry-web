// The company's event stream: POST /events/ticket, then GET /events?ticket=... (text/event-stream).
// The simulation hands the events over directly, as the open stream would.
import { api } from './api/client';
import { openStream } from './api/mock';

function opened(ticket: string): void {
	api.report({
		request: { method: 'GET', path: `/api/v1/events?ticket=${ticket}` },
		response: {
			status: 200,
			body: '(stream aberto: os eventos chegam por esta conexão)',
			headers: { 'Content-Type': 'text/event-stream' },
		},
		failure: null,
		ms: 0,
	});
}

function received(name: string, onEvent: (name: string) => void): void {
	if (name === 'heartbeat') return;
	api.report({
		request: { method: 'GET', path: '/api/v1/events' },
		response: null,
		failure: null,
		ms: 0,
		event: { name, data: name },
	});
	onEvent(name);
}

export async function connect(token: string, onEvent: (name: string) => void): Promise<void> {
	const { ticket } = await api.call<{ ticket: string }>('POST', '/api/v1/events/ticket', { token });
	if (openStream(ticket, (name) => received(name, onEvent))) opened(ticket);
}
