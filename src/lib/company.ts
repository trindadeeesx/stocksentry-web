// The company this page works for. stocksentry starts empty, so on load the page registers the
// Armazém Itinga, its products, their first stock and an alert e-mail, all through the API.
import { api } from './api/client';
import type { AuthResponse, MovementResponse, ProductResponse, Unit } from './api/types';

export interface Company {
	token: string;
	tenantId: string;
	email: string;
	person: string;
	name: string;
}

const products: { name: string; sku: string; unit: Unit; minStock: number; first: number }[] = [
	{ name: 'Arroz tipo 1, pacote de 5 kg', sku: 'ARR-5KG', unit: 'UN', minStock: 20, first: 64 },
	{ name: 'Feijão carioca, 1 kg', sku: 'FEI-1KG', unit: 'UN', minStock: 30, first: 41 },
	{ name: 'Óleo de soja, 900 ml', sku: 'OLE-900', unit: 'UN', minStock: 24, first: 27 },
	{ name: 'Farinha de trigo a granel', sku: 'FAR-GRANEL', unit: 'KG', minStock: 25, first: 40.5 },
];

let current: Company | null = null;
const listeners = new Set<(company: Company) => void>();

export function company(): Company | null {
	return current;
}

export function onCompany(listener: (company: Company) => void): void {
	listeners.add(listener);
}

/** A random tail, so a company signed up twice (the tenant test) never repeats a slug or e-mail. */
export function tail(): string {
	return crypto.randomUUID().slice(0, 4);
}

export async function registerCompany(
	name: string,
	slug: string,
	person: string,
	email: string,
): Promise<Company> {
	const auth = await api.call<AuthResponse>('POST', '/api/v1/auth/register', {
		body: {
			tenantName: name,
			tenantSlug: slug,
			name: person,
			email,
			password: `demo-${tail()}-estoque`,
		},
	});
	return { token: auth.token, tenantId: auth.tenantId, email: auth.email, person, name };
}

export async function setup(): Promise<Company> {
	const created = await registerCompany(
		'Armazém Itinga',
		'armazem-itinga',
		'Marta Siqueira',
		'gerente@exemplo.com',
	);
	for (const item of products) {
		const product = await api.call<ProductResponse>('POST', '/api/v1/products', {
			token: created.token,
			body: { name: item.name, sku: item.sku, unit: item.unit, minStock: item.minStock },
		});
		await api.call<MovementResponse>('POST', `/api/v1/products/${product.id}/movements`, {
			token: created.token,
			body: { type: 'ENTRY', quantity: item.first, reason: 'Estoque inicial' },
		});
	}
	await api.call('POST', '/api/v1/alerts/config', {
		token: created.token,
		body: { type: 'EMAIL', destination: 'compras@exemplo.com' },
	});
	current = created;
	for (const listener of listeners) listener(created);
	return created;
}
