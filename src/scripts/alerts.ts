// "Alertas": who gets the e-mails and what fired. When an alert event arrives on the stream, the
// page reads the history and shows the new alerts as a toast, wherever the visitor is.
import { $, el, isShown, say, whenShown } from '@trindade/api-console/dom';
import { api } from '../lib/api/client';
import type { AlertConfigResponse, AlertResponse, PagedModel } from '../lib/api/types';
import { company } from '../lib/company';
import { clock, explain } from '../lib/words';
import { toast } from './live';

const configs = $('[data-configs]');
const history = $('[data-history]');
const empty = $('[data-history-empty]');
const form = $<HTMLFormElement>('[data-config-form]');
const answer = $('[data-config-answer]');
let seen = new Set<string>();

async function loadConfigs(): Promise<void> {
	const signed = company();
	if (!signed) return;
	try {
		const list = await api.call<AlertConfigResponse[]>('GET', '/api/v1/alerts/config', {
			token: signed.token,
		});
		configs.replaceChildren(
			...list.map((c) =>
				el('li', {}, el('span', {}, c.destination || '(sem endereço)'), el('small', {}, 'e-mail')),
			),
		);
	} catch (error) {
		say(answer, explain(error));
	}
}

async function loadHistory(): Promise<AlertResponse[]> {
	const signed = company();
	if (!signed) return [];
	try {
		const page = await api.call<PagedModel<AlertResponse>>(
			'GET',
			'/api/v1/alerts/history?page=0&size=12',
			{ token: signed.token },
		);
		const fresh = page.content.filter((a) => !seen.has(a.id));
		empty.hidden = page.content.length > 0;
		history.replaceChildren(
			...page.content.map((a) =>
				el(
					'li',
					fresh.includes(a) && seen.size > 0 ? { 'data-new': '' } : {},
					el('span', {}, `${a.productName} abaixo do mínimo`),
					el(
						'small',
						{},
						`${clock(a.triggeredAt)}, pra ${a.destination} `,
						a.status === 'SENT'
							? el('span', { class: 'sent' }, 'enviado')
							: el('span', { class: 'failed' }, 'falhou'),
					),
				),
			),
		);
		seen = new Set(page.content.map((a) => a.id));
		return fresh;
	} catch (error) {
		empty.hidden = false;
		empty.textContent = explain(error);
		return [];
	}
}

/** Called for every event on the stream. */
export function onStreamEvent(name: string): void {
	if (name === 'config' && isShown('alertas')) void loadConfigs();
	if (name !== 'alert') return;
	void (async () => {
		const fresh = await loadHistory();
		const first = fresh[0];
		if (!first) return;
		const to = [...new Set(fresh.map((a) => a.destination))].join(' e ');
		toast(
			'Alerta enviado',
			`${first.productName} ficou abaixo do mínimo. Aviso mandado pra ${to}.`,
		);
	})();
}

form.addEventListener('submit', (event) => {
	event.preventDefault();
	const signed = company();
	if (!signed) return;
	const field = form.elements.namedItem('destination') as HTMLInputElement;
	const destination = field.value.trim();
	if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(destination)) {
		say(answer, 'Digite um e-mail válido, como estoque@exemplo.com.');
		return;
	}
	void (async () => {
		try {
			await api.call('POST', '/api/v1/alerts/config', {
				token: signed.token,
				body: { type: 'EMAIL', destination },
			});
			say(answer, `${destination} também vai receber os próximos alertas.`, 'ok');
			field.value = '';
			await loadConfigs();
		} catch (error) {
			say(answer, explain(error));
		}
	})();
});

whenShown('alertas', () => {
	void loadConfigs();
	void loadHistory();
});
