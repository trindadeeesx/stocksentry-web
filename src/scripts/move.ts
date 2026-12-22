// "Registrar movimentação": POST /products/{id}/movements, and the latest movements. A movement
// that leaves a product under its minimum makes the API fire an alert after the write; the page
// waits a moment for it to arrive on the event stream and says whether it came.
import { $, el, say } from '@trindade/api-console/dom';
import { api, ApiFailure } from '../lib/api/client';
import type { MovementResponse, MovementType, PagedModel } from '../lib/api/types';
import { company } from '../lib/company';
import { amount, clock, explain, movementLabel, parseNumber, quantity } from '../lib/words';
import { alertsSoFar } from './live';
import { loadProducts, productById } from './stock';

const form = $<HTMLFormElement>('[data-move-form]');
const answer = $('[data-move-answer]');
const moves = $('[data-moves]');
const hint = $('[data-type-hint]');
const hints: Record<MovementType, string> = {
	EXIT: 'Tira do estoque o que saiu do armazém.',
	ENTRY: 'Soma ao estoque o que chegou.',
	ADJUSTMENT: 'Troca o estoque pelo número contado na prateleira.',
};
const done: Record<MovementType, string> = {
	EXIT: 'Saída registrada',
	ENTRY: 'Entrada registrada',
	ADJUSTMENT: 'Contagem registrada',
};

export async function loadMoves(): Promise<void> {
	const signed = company();
	if (!signed) return;
	try {
		const page = await api.call<PagedModel<MovementResponse>>(
			'GET',
			'/api/v1/movements?page=0&size=6',
			{ token: signed.token },
		);
		moves.replaceChildren(
			...page.content.map((m) => {
				const unit = productById(m.productId)?.unit;
				return el(
					'li',
					{},
					el('span', { class: 'type', 'data-type': m.type }, movementLabel[m.type]),
					el('span', {}, `${quantity(m.quantity, unit)} de ${m.productName}`),
					el('span', { class: 'change' }, `${amount(m.stockBefore)} → ${amount(m.stockAfter)}`),
					el(
						'small',
						{},
						`${clock(m.createdAt)}, por ${m.performedBy}${m.reason ? `: ${m.reason}` : ''}`,
					),
				);
			}),
		);
	} catch (error) {
		moves.replaceChildren(el('li', {}, explain(error)));
	}
}

function pause(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

form.addEventListener('change', (event) => {
	const target = event.target as HTMLInputElement;
	if (target.name === 'type') hint.textContent = hints[target.value as MovementType];
});

form.addEventListener('submit', (event) => {
	event.preventDefault();
	const signed = company();
	if (!signed) return;
	const field = (name: string): string => (form.elements.namedItem(name) as HTMLInputElement).value;
	const type = (form.elements.namedItem('type') as RadioNodeList).value as MovementType;
	const product = productById(field('productId'));
	if (!product) return;
	void (async () => {
		const before = alertsSoFar();
		try {
			const m = await api.call<MovementResponse>(
				'POST',
				`/api/v1/products/${product.id}/movements`,
				{
					token: signed.token,
					body: { type, quantity: parseNumber(field('quantity')), reason: field('reason') },
				},
			);
			const text = `${done[type]}: ${m.productName} foi de ${amount(m.stockBefore)} pra ${quantity(m.stockAfter, product.unit)}.`;
			say(answer, text, 'ok');
			(form.elements.namedItem('quantity') as HTMLInputElement).value = '';
			await loadProducts();
			void loadMoves();
			if (m.stockAfter < product.minStock) {
				say(answer, `${text} Ficou abaixo do mínimo...`, 'ok');
				await pause(1200);
				say(
					answer,
					alertsSoFar() > before
						? `${text} Ficou abaixo do mínimo, e o comprador foi avisado na hora.`
						: `${text} Continua abaixo do mínimo, mas o comprador já foi avisado há menos de 30 minutos, então não sai outro e-mail.`,
					'ok',
				);
			} else if (m.stockBefore < product.minStock) {
				say(
					answer,
					`${text} Voltou pra cima do mínimo: se cair de novo, sai um alerta novo.`,
					'ok',
				);
			}
		} catch (error) {
			say(
				answer,
				error instanceof ApiFailure && error.detail === 'Insufficient stock'
					? `Não tem tudo isso no estoque: são só ${quantity(product.currentStock, product.unit)}. Nada foi registrado.`
					: explain(error),
			);
		}
	})();
});
