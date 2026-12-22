// Renders each exchange reported by the API client into the HTTP log (HttpLog in ConsoleShell).
import type { Client, Exchange } from './client';
import { $ } from './dom';
import { bodies, short, statusText } from './format';

const MAX_ENTRIES = 60;

function keyOf(exchange: Exchange): string {
	return `${exchange.request.service ?? ''} ${exchange.request.path} ${statusText(exchange)}`;
}

/** Same read again (a page polling an order): counted on the entry instead of a new line. */
function sameRead(entry: Element | null, exchange: Exchange): entry is HTMLElement {
	return (
		entry instanceof HTMLElement &&
		exchange.request.method === 'GET' &&
		!exchange.group &&
		!exchange.event &&
		entry.dataset.key === keyOf(exchange)
	);
}

export function startLog(client: Client): void {
	const list = $('[data-log-list]');
	const template = $<HTMLTemplateElement>('[data-log-entry]');
	const announce = $('[data-log-announce]');
	const latest = $('[data-log-latest]');

	client.onExchange((exchange) => {
		// With more than one service, the service name goes before the path.
		const where = exchange.request.service ? `${exchange.request.service} ` : '';
		const path = where + (exchange.event ? '/api/v1/events' : exchange.request.path);
		const line = `${exchange.event ? 'SSE' : exchange.request.method} ${short(path.split('?')[0] ?? '')}: ${statusText(exchange)}`;
		announce.textContent = line;
		latest.textContent = line;
		latest.hidden = false;

		const top = list.firstElementChild;
		if (sameRead(top, exchange)) {
			const times = Number(top.dataset.times ?? '1') + 1;
			top.dataset.times = String(times);
			$('[data-path]', top).textContent = `${short(path)} (${String(times)}×)`;
			$('[data-ms]', top).textContent = `${String(exchange.ms)} ms`;
			$('[data-bodies]', top).replaceChildren(...bodies(exchange));
			return;
		}

		const entry = template.content.firstElementChild?.cloneNode(true);
		if (!(entry instanceof HTMLElement)) return;
		entry.dataset.key = keyOf(exchange);
		$('[data-method]', entry).textContent = exchange.event ? 'SSE' : exchange.request.method;
		$('[data-path]', entry).textContent = exchange.group
			? `${String(exchange.group.count)} × ${short(path)}`
			: short(path);
		const status = $('[data-status]', entry);
		status.textContent = statusText(exchange);
		status.dataset.class = exchange.event ? 'e' : String(exchange.response?.status ?? 0).charAt(0);
		$('[data-ms]', entry).textContent = exchange.event ? 'evento' : `${String(exchange.ms)} ms`;
		$('[data-bodies]', entry).append(...bodies(exchange));
		list.prepend(entry);
		while (list.children.length > MAX_ENTRIES) list.lastElementChild?.remove();
	});

	$('[data-log-clear]').addEventListener('click', () => {
		list.replaceChildren();
	});
}
