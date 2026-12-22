// "Estoque agora": the company's products as shelf tags, the product select of the movement form,
// the tags' quick buttons, and the form that registers a new product.
import { $, el, say } from '@trindade/api-console/dom';
import { api, ApiFailure } from '../lib/api/client';
import type { PagedModel, ProductResponse } from '../lib/api/types';
import { company } from '../lib/company';
import { amount, explain, parseNumber, quantity, unitLabel } from '../lib/words';

const list = $('[data-labels]');
const template = $<HTMLTemplateElement>('[data-label-template]');
const select = $<HTMLSelectElement>('[data-product-select]');
const moveForm = $<HTMLFormElement>('[data-move-form]');
const productForm = $<HTMLFormElement>('[data-product-form]');
const productAnswer = $('[data-product-answer]');
export let products: ProductResponse[] = [];

/** Opens the movement form on this product and type, ready for the quantity. */
function prepare(product: ProductResponse, type: string): void {
	select.value = product.id;
	const radio = moveForm.querySelector<HTMLInputElement>(`input[name="type"][value="${type}"]`);
	if (radio) {
		radio.checked = true;
		radio.dispatchEvent(new Event('change', { bubbles: true }));
	}
	$('[data-move-answer]').textContent = '';
	const field = $<HTMLInputElement>('#mov-quantidade');
	const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	moveForm.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
	field.focus({ preventScroll: true });
}

function tag(product: ProductResponse): HTMLElement {
	const item = template.content.firstElementChild?.cloneNode(true) as HTMLElement;
	const scale = Math.max(product.currentStock, product.minStock * 2, 1);
	$('[data-sku]', item).textContent = product.sku;
	$('[data-name]', item).textContent = product.name;
	$('[data-stock]', item).textContent = amount(product.currentStock);
	$('[data-unit]', item).textContent = unitLabel[product.unit];
	$('[data-fill]', item).style.width = `${String((product.currentStock / scale) * 100)}%`;
	$('[data-min]', item).style.left = `${String((product.minStock / scale) * 100)}%`;
	$('[data-minimum]', item).textContent = `Mínimo: ${quantity(product.minStock, product.unit)}`;
	if (product.critical) item.dataset.critical = '';
	for (const button of item.querySelectorAll<HTMLButtonElement>('[data-act]')) {
		button.append(el('span', { class: 'sr-only' }, `: ${product.name}`));
		button.addEventListener('click', () => {
			prepare(product, button.dataset.act ?? 'EXIT');
		});
	}
	return item;
}

export function productById(id: string): ProductResponse | undefined {
	return products.find((product) => product.id === id);
}

export async function loadProducts(): Promise<void> {
	const signed = company();
	if (!signed) return;
	try {
		const page = await api.call<PagedModel<ProductResponse>>(
			'GET',
			'/api/v1/products?page=0&size=50',
			{ token: signed.token },
		);
		products = page.content;
		list.replaceChildren(...products.map(tag));
		list.removeAttribute('aria-busy');
		const chosen = select.value;
		select.replaceChildren(...products.map((p) => el('option', { value: p.id }, p.name)));
		const oil = products.find((p) => p.sku === 'OLE-900');
		select.value = productById(chosen) ? chosen : (oil?.id ?? products[0]?.id ?? '');
	} catch (error) {
		list.replaceChildren(el('li', {}, explain(error)));
	}
}

productForm.addEventListener('submit', (event) => {
	event.preventDefault();
	const signed = company();
	if (!signed) return;
	const field = (name: string): string =>
		(productForm.elements.namedItem(name) as HTMLInputElement).value.trim();
	void (async () => {
		try {
			const created = await api.call<ProductResponse>('POST', '/api/v1/products', {
				token: signed.token,
				body: {
					name: field('name'),
					sku: field('sku').toUpperCase(),
					unit: field('unit'),
					minStock: parseNumber(field('minStock')),
				},
			});
			say(
				productAnswer,
				`${created.name} cadastrado, com estoque zerado. Dê a primeira entrada pelo formulário.`,
				'ok',
			);
			productForm.reset();
			await loadProducts();
		} catch (error) {
			say(
				productAnswer,
				error instanceof ApiFailure && error.status === 409
					? 'Já existe um produto com esse código neste armazém. Use outro.'
					: explain(error),
			);
		}
	})();
});
