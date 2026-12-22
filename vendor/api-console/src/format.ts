// How an exchange reads on screen: short ids, hidden secrets, the status line and the full
// request and response. Shared by the HTTP log and by fronts that show requests their own way.
import type { Exchange } from './client';
import { el } from './dom';

/** Ids cut to their first block in the list; the full path is inside the entry. */
export function short(path: string): string {
	return path.replace(
		/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g,
		(id) => `${id.slice(0, 8)}…`,
	);
}

export function json(value: unknown): string {
	return typeof value === 'string' ? value : JSON.stringify(value, null, 2);
}

/** Tokens are shortened so the log stays readable: the real header carries the whole JWT. */
function cut(token: string): string {
	return `${token.slice(0, 18)}…`;
}

export function hideSecrets(value: unknown): unknown {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) return value;
	const shown: Record<string, unknown> = { ...(value as Record<string, unknown>) };
	if ('password' in shown) shown.password = '••••••••';
	if (typeof shown.token === 'string') shown.token = cut(shown.token);
	return shown;
}

export function statusText(exchange: Exchange): string {
	if (exchange.event) return `event: ${exchange.event.name}`;
	if (exchange.group) {
		return Object.entries(exchange.group.statuses)
			.map(([status, count]) => `${String(count)} × ${status === '0' ? 'sem resposta' : status}`)
			.join(', ');
	}
	if (!exchange.response) return 'sem resposta';
	const body = exchange.response.body as { code?: unknown } | null;
	return typeof body?.code === 'string'
		? `${String(exchange.response.status)} ${body.code}`
		: String(exchange.response.status);
}

function headerLines(headers: Record<string, string>): string {
	return Object.entries(headers)
		.map(([name, value]) => `${name}: ${value}`)
		.join('\n');
}

export function bodies(exchange: Exchange): Node[] {
	const nodes: Node[] = [];
	const { request, response } = exchange;
	if (exchange.event) {
		nodes.push(
			el('p', {}, 'Evento recebido no stream aberto'),
			el(
				'pre',
				{ tabindex: '0' },
				`event: ${exchange.event.name}\ndata: ${json(exchange.event.data)}`,
			),
		);
		return nodes;
	}
	nodes.push(
		el('p', {}, request.service ? `Pedido ao ${request.service}` : 'Pedido'),
		el('pre', { tabindex: '0' }, `${request.method} ${request.path}`),
	);
	if (exchange.group)
		nodes.push(el('p', {}, `${exchange.group.label}. Abaixo, um dos pedidos e uma das respostas.`));
	const sent = headerLines({
		...(request.token ? { Authorization: `Bearer ${cut(request.token)}` } : {}),
		...(request.body === undefined ? {} : { 'Content-Type': 'application/json' }),
		...request.headers,
	});
	if (sent) nodes.push(el('p', {}, 'Cabeçalhos'), el('pre', { tabindex: '0' }, sent));
	if (request.body !== undefined)
		nodes.push(
			el('p', {}, 'Corpo do pedido'),
			el('pre', { tabindex: '0' }, json(hideSecrets(request.body))),
		);
	if (exchange.failure) nodes.push(el('p', {}, `Sem resposta: ${exchange.failure}`));
	if (response) {
		const received = headerLines(response.headers);
		if (received)
			nodes.push(el('p', {}, 'Cabeçalhos da resposta'), el('pre', { tabindex: '0' }, received));
		nodes.push(
			el('p', {}, `Resposta ${String(response.status)}`),
			el(
				'pre',
				{ tabindex: '0' },
				response.body === null ? '(sem corpo)' : json(hideSecrets(response.body)),
			),
		);
	}
	return nodes;
}
