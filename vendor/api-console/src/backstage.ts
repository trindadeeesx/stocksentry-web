// "Ver por dentro": every exchange the page makes, newest first, in a dialog the app draws in its
// own style. The opening button counts the requests, so they are there for whoever wants them and
// out of the way. The markup is the app's; this only needs its data attributes:
// [data-backstage] (a <dialog>), [data-backstage-list], [data-backstage-count],
// [data-backstage-open] and [data-backstage-close].
import type { Client, Exchange } from './client';
import { $, el } from './dom';
import { bodies, short, statusText } from './format';

const MAX_ENTRIES = 80;

function entry(exchange: Exchange): HTMLElement {
	const status = statusText(exchange);
	const path = exchange.group
		? `${String(exchange.group.count)} × ${short(exchange.request.path)}`
		: short(exchange.request.path);
	return el(
		'li',
		{},
		el(
			'details',
			{},
			el(
				'summary',
				{},
				el('span', { class: 'method' }, exchange.request.method),
				el('span', { class: 'path' }, path),
				el('span', { class: 'status', 'data-class': status.charAt(0) }, status),
				el('span', { class: 'ms' }, `${String(exchange.ms)} ms`),
			),
			el('div', { class: 'full' }, ...bodies(exchange)),
		),
	);
}

export function mountBackstage(api: Client): void {
	const sheet = $<HTMLDialogElement>('[data-backstage]');
	const list = $('[data-backstage-list]');
	const count = $('[data-backstage-count]');
	let made = 0;

	api.onExchange((exchange) => {
		made += exchange.group?.count ?? 1;
		count.textContent = String(made);
		list.prepend(entry(exchange));
		while (list.children.length > MAX_ENTRIES) list.lastElementChild?.remove();
	});

	$('[data-backstage-open]').addEventListener('click', () => sheet.showModal());
	$('[data-backstage-close]').addEventListener('click', () => sheet.close());
	sheet.addEventListener('click', (event) => {
		if (event.target === sheet) sheet.close();
	});
}
