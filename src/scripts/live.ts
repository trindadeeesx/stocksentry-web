// The live alerts: the dot in the header, a count of alert events, and the toasts.
import { $, el } from '@trindade/api-console/dom';

const live = $('[data-live]');
const liveText = $('[data-live-text]');
const toasts = $('[data-toasts]');
const TOAST_MS = 9000;
let alerts = 0;
let timer = 0;

export function alertsSoFar(): number {
	return alerts;
}

export function showLive(on: boolean): void {
	live.dataset.state = on ? 'on' : 'off';
	liveText.textContent = on ? 'Alertas ao vivo: conectado' : 'Alertas ao vivo: desligado';
}

export function flash(name: string): void {
	if (name !== 'alert') return;
	alerts += 1;
	live.dataset.state = 'event';
	liveText.textContent = 'Alerta recebido agora';
	window.clearTimeout(timer);
	timer = window.setTimeout(() => {
		showLive(true);
	}, 3000);
}

export function toast(title: string, text: string): void {
	const item = el('div', { class: 'toast' }, el('strong', {}, title), el('span', {}, text));
	toasts.append(item);
	while (toasts.children.length > 3) toasts.firstElementChild?.remove();
	window.setTimeout(() => {
		item.remove();
	}, TOAST_MS);
}
