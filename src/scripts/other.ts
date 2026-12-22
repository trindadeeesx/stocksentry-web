// "Outra empresa": a second company signs in with its own token and asks for the warehouse's
// rice by id, then tries to move it. stocksentry answers 404, as if it did not exist.
import { $, el } from '@trindade/api-console/dom';
import { api, ApiFailure } from '../lib/api/client';
import type { PagedModel, ProductResponse } from '../lib/api/types';
import { company, registerCompany, tail } from '../lib/company';
import { explain, quantity } from '../lib/words';
import { products } from './stock';

const run = $<HTMLButtonElement>('[data-other-run]');
const checks = $('[data-other-checks]');

function check(text: string, ok: boolean): void {
	checks.append(
		el(
			'li',
			{ 'data-tone': ok ? 'ok' : 'error' },
			el('span', { class: 'mark', 'aria-hidden': 'true' }, ok ? '✓' : '✗'),
			el('span', {}, text),
		),
	);
}

async function status(work: () => Promise<unknown>): Promise<number> {
	try {
		await work();
		return 200;
	} catch (error) {
		if (error instanceof ApiFailure) return error.status;
		throw error;
	}
}

run.addEventListener('click', () => {
	const owner = company();
	const rice = products.find((p) => p.sku === 'ARR-5KG') ?? products[0];
	if (!owner || !rice) return;
	void (async () => {
		run.disabled = true;
		checks.replaceChildren();
		try {
			const end = tail();
			const other = await registerCompany(
				'Mercearia Sambaqui',
				`mercearia-sambaqui-${end}`,
				'Davi Rocha',
				`davi-${end}@exemplo.com`,
			);
			check('A Mercearia Sambaqui entrou com a conta dela.', true);

			const list = await api.call<PagedModel<ProductResponse>>(
				'GET',
				'/api/v1/products?page=0&size=50',
				{ token: other.token },
			);
			check(
				list.content.length === 0
					? 'A lista de produtos dela veio vazia: nenhum produto do Armazém aparece.'
					: `A lista dela trouxe ${String(list.content.length)} produtos.`,
				list.content.length === 0,
			);

			const read = await status(() =>
				api.call('GET', `/api/v1/products/${rice.id}`, { token: other.token }),
			);
			check(
				read === 404
					? `Pedindo o ${rice.name} pelo código interno dele, o sistema responde que esse produto não existe.`
					: 'O sistema mostrou o produto do Armazém pra Mercearia.',
				read === 404,
			);

			const write = await status(() =>
				api.call('POST', `/api/v1/products/${rice.id}/movements`, {
					token: other.token,
					body: { type: 'EXIT', quantity: 1, reason: 'Teste de outra empresa' },
				}),
			);
			check(
				write === 404
					? 'Tentando dar saída nesse arroz: recusado do mesmo jeito, e nada foi gravado.'
					: 'A Mercearia conseguiu mexer no estoque do Armazém.',
				write === 404,
			);

			const mine = await api.call<ProductResponse>('GET', `/api/v1/products/${rice.id}`, {
				token: owner.token,
			});
			check(
				`De volta ao Armazém, o arroz continua com ${quantity(mine.currentStock, mine.unit)}.`,
				mine.currentStock === rice.currentStock,
			);
		} catch (error) {
			check(explain(error), false);
		} finally {
			run.disabled = false;
		}
	})();
});
