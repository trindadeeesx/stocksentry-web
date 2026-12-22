// stocksentry simulated in the browser: same routes, status codes and `{ "error": "..." }` bodies as
// the Java code (AuthService, ProductService, StockService, AlertService, GlobalExceptionHandler).
// Every company only sees its own data. A movement that leaves a product under its minimum fires
// the alert after the response, like the AFTER_COMMIT listener, with the 30-minute cooldown, and
// the company's open event streams get an "alert" event.
import type { ApiRequest } from '@trindade/api-console/client';
import { json, parts, SimError, simulation } from '@trindade/api-console/sim';
import type {
	AlertConfigResponse,
	AlertResponse,
	AlertType,
	MovementResponse,
	MovementType,
	ProductResponse,
	Unit,
} from './types';

interface Tenant {
	id: string;
	name: string;
	slug: string;
}

interface User {
	id: string;
	name: string;
	email: string;
	password: string;
	role: 'ADMIN' | 'OPERATOR';
	tenantId: string;
	createdAt: string;
}

interface Product {
	id: string;
	tenantId: string;
	name: string;
	sku: string;
	unit: Unit;
	stock: number;
	minStock: number;
	active: boolean;
	createdAt: string;
	lastAlert: number | null;
}

interface Movement extends MovementResponse {
	tenantId: string;
}

interface Config extends AlertConfigResponse {
	tenantId: string;
}

interface Alert extends AlertResponse {
	tenantId: string;
}

const COOLDOWN_MS = 30 * 60 * 1000;
const tenants = new Map<string, Tenant>();
const users = new Map<string, User>();
const products = new Map<string, Product>();
const movements: Movement[] = [];
const configs = new Map<string, Config>();
const alerts: Alert[] = [];
const tickets = new Map<string, string>();
const streams = new Map<string, Set<(event: string) => void>>();

/** LocalDateTime, as the Java side serializes it: São Paulo time without an offset. */
function localNow(): string {
	return new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 19);
}

function publish(tenantId: string, event: string): void {
	for (const listener of streams.get(tenantId) ?? []) listener(event);
}

/** Opens a stream with a ticket from POST /events/ticket; single use, like SseTicketService. */
export function openStream(ticket: string, listener: (event: string) => void): boolean {
	const tenantId = tickets.get(ticket);
	if (!tenantId) return false;
	tickets.delete(ticket);
	const set = streams.get(tenantId) ?? new Set();
	set.add(listener);
	streams.set(tenantId, set);
	return true;
}

function round(value: number): number {
	return Math.round(value * 1000) / 1000;
}

function productResponse(p: Product): ProductResponse {
	return {
		id: p.id,
		name: p.name,
		sku: p.sku,
		unit: p.unit,
		currentStock: round(p.stock),
		minStock: p.minStock,
		active: p.active,
		critical: p.stock < p.minStock,
		createdAt: p.createdAt,
	};
}

function strip<T extends { tenantId: string }>(item: T): Omit<T, 'tenantId'> {
	const { tenantId: _ignored, ...rest } = item;
	void _ignored;
	return rest;
}

function paged<T>(items: T[], query: URLSearchParams) {
	const number = Math.max(Number(query.get('page') ?? 0), 0);
	const size = Math.min(Math.max(Number(query.get('size') ?? 20), 1), 100);
	return json(200, {
		content: items.slice(number * size, number * size + size),
		page: { size, number, totalElements: items.length, totalPages: Math.ceil(items.length / size) },
	});
}

/** MethodArgumentNotValidException: 400 with the failing fields. */
class ValidationError extends Error {
	constructor(readonly fields: Record<string, string>) {
		super('Validation failed');
	}
}

function invalid(fields: Record<string, string>): never {
	throw new ValidationError(fields);
}

function blank(value: unknown): boolean {
	return typeof value !== 'string' || !value.trim();
}

function token(user: User): string {
	return `sim.${btoa(user.id)}.demo`;
}

function authResponse(user: User) {
	return { token: token(user), email: user.email, role: user.role, tenantId: user.tenantId };
}

function signedIn(request: ApiRequest): User {
	const match = /^sim\.([^.]+)\.demo$/.exec(request.token ?? '');
	const user = match?.[1] ? users.get(atob(match[1])) : undefined;
	if (!user) throw new SimError(401, null, '');
	return user;
}

function register(body: Record<string, unknown>) {
	const fields: Record<string, string> = {};
	for (const name of ['tenantName', 'name'] as const)
		if (blank(body[name])) fields[name] = 'must not be blank';
	if (blank(body.tenantSlug) || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(String(body.tenantSlug)))
		fields.tenantSlug = 'must match "^[a-z0-9]+(-[a-z0-9]+)*$"';
	if (blank(body.email) || !/^[^@\s]+@[^@\s]+$/.test(String(body.email)))
		fields.email = 'must be a well-formed email address';
	if (blank(body.password) || String(body.password).length < 8)
		fields.password = 'size must be between 8 and 2147483647';
	if (Object.keys(fields).length) invalid(fields);
	const email = String(body.email).toLowerCase();
	if ([...tenants.values()].some((t) => t.slug === body.tenantSlug))
		throw new SimError(409, null, 'Slug already in use');
	if ([...users.values()].some((u) => u.email === email))
		throw new SimError(409, null, 'Email already in use');
	const tenant: Tenant = {
		id: crypto.randomUUID(),
		name: String(body.tenantName),
		slug: String(body.tenantSlug),
	};
	tenants.set(tenant.id, tenant);
	const user: User = {
		id: crypto.randomUUID(),
		name: String(body.name),
		email,
		password: String(body.password),
		role: 'ADMIN',
		tenantId: tenant.id,
		createdAt: localNow(),
	};
	users.set(user.id, user);
	return json(201, authResponse(user));
}

function login(body: Record<string, unknown>) {
	const user = [...users.values()].find((u) => u.email === String(body.email ?? '').toLowerCase());
	if (!user || user.password !== body.password)
		throw new SimError(401, null, 'Invalid email or password');
	return json(200, authResponse(user));
}

function productFor(user: User, id: string | undefined): Product {
	const product = id ? products.get(id) : undefined;
	if (!product || product.tenantId !== user.tenantId || !product.active)
		throw new SimError(404, null, 'Product not found');
	return product;
}

const units: Unit[] = ['UN', 'KG', 'L', 'CX'];

function createProduct(user: User, body: Record<string, unknown>) {
	const fields: Record<string, string> = {};
	if (blank(body.name)) fields.name = 'must not be blank';
	if (blank(body.sku)) fields.sku = 'must not be blank';
	if (!units.includes(body.unit as Unit)) fields.unit = 'must not be null';
	if (typeof body.minStock !== 'number' || body.minStock < 0)
		fields.minStock = 'must be greater than or equal to 0.0';
	if (Object.keys(fields).length) invalid(fields);
	if ([...products.values()].some((p) => p.tenantId === user.tenantId && p.sku === body.sku))
		throw new SimError(409, null, 'SKU already exists for this tenant');
	const product: Product = {
		id: crypto.randomUUID(),
		tenantId: user.tenantId,
		name: String(body.name),
		sku: String(body.sku),
		unit: body.unit as Unit,
		stock: 0,
		minStock: Number(body.minStock),
		active: true,
		createdAt: localNow(),
		lastAlert: null,
	};
	products.set(product.id, product);
	return json(201, productResponse(product));
}

/** AlertService.processStockAlert: first time under the minimum fires, then 30 min of quiet. */
function processAlert(productId: string): void {
	const product = products.get(productId);
	if (!product || product.stock >= product.minStock) return;
	const active = [...configs.values()].filter((c) => c.tenantId === product.tenantId && c.active);
	if (!active.length) return;
	const now = Date.now();
	if (product.lastAlert !== null && now - product.lastAlert < COOLDOWN_MS) return;
	product.lastAlert = now;
	for (const config of active) {
		alerts.unshift({
			id: crypto.randomUUID(),
			tenantId: product.tenantId,
			productName: product.name,
			type: config.type,
			destination: config.destination,
			// No e-mail leaves the simulation; an empty address fails like a refused send.
			status: config.type === 'EMAIL' && !config.destination ? 'FAILED' : 'SENT',
			triggeredAt: localNow(),
		});
	}
	publish(product.tenantId, 'alert');
}

function move(user: User, product: Product, body: Record<string, unknown>) {
	const fields: Record<string, string> = {};
	if (!['ENTRY', 'EXIT', 'ADJUSTMENT'].includes(String(body.type)))
		fields.type = 'must not be null';
	if (typeof body.quantity !== 'number' || body.quantity < 0.001)
		fields.quantity = 'must be greater than or equal to 0.001';
	if (Object.keys(fields).length) invalid(fields);
	const type = body.type as MovementType;
	const quantity = Number(body.quantity);
	const wasBelow = product.stock < product.minStock;
	const before = product.stock;
	const after =
		type === 'ENTRY' ? before + quantity : type === 'EXIT' ? before - quantity : quantity;
	if (after < 0) throw new SimError(400, null, 'Insufficient stock');
	product.stock = round(after);
	const movement: Movement = {
		id: crypto.randomUUID(),
		tenantId: user.tenantId,
		productId: product.id,
		productName: product.name,
		type,
		quantity,
		stockBefore: round(before),
		stockAfter: product.stock,
		reason: typeof body.reason === 'string' && body.reason ? body.reason : null,
		performedBy: user.name,
		createdAt: localNow(),
	};
	movements.unshift(movement);
	if (product.stock < product.minStock) setTimeout(() => processAlert(product.id), 250);
	else if (wasBelow) product.lastAlert = null;
	return json(201, strip(movement));
}

function createConfig(user: User, body: Record<string, unknown>) {
	if (body.type !== 'EMAIL' && body.type !== 'PUSH') invalid({ type: 'must not be null' });
	const config: Config = {
		id: crypto.randomUUID(),
		tenantId: user.tenantId,
		type: body.type as AlertType,
		destination: typeof body.destination === 'string' ? body.destination : '',
		active: true,
	};
	configs.set(config.id, config);
	publish(user.tenantId, 'config');
	return json(201, strip(config));
}

function route(request: ApiRequest) {
	const { path, query } = parts(request);
	const body = (request.body ?? {}) as Record<string, unknown>;
	const [resource, id, sub] = path.split('/').slice(3);
	const method = request.method;
	if (resource === 'auth' && method === 'POST' && id === 'register') return register(body);
	if (resource === 'auth' && method === 'POST' && id === 'login') return login(body);
	const user = signedIn(request);
	const own = <T extends { tenantId: string }>(items: T[]) =>
		items.filter((item) => item.tenantId === user.tenantId).map(strip);

	if (resource === 'auth' && method === 'GET' && id === 'me') {
		const tenant = tenants.get(user.tenantId);
		return json(200, {
			user: { id: user.id, name: user.name, email: user.email, role: user.role, tenant },
		});
	}
	if (resource === 'products') {
		if (method === 'POST' && !id) return createProduct(user, body);
		const mine = [...products.values()].filter((p) => p.tenantId === user.tenantId && p.active);
		if (method === 'GET' && !id) return paged(mine.map(productResponse), query);
		if (method === 'GET' && id === 'critical')
			return json(200, mine.filter((p) => p.stock < p.minStock).map(productResponse));
		if (method === 'GET' && id === 'out-of-stock')
			return json(200, mine.filter((p) => p.stock <= 0).map(productResponse));
		const product = productFor(user, id);
		if (method === 'GET' && !sub) return json(200, productResponse(product));
		if (method === 'POST' && sub === 'movements') return move(user, product, body);
		if (method === 'GET' && sub === 'movements')
			return paged(own(movements.filter((m) => m.productId === product.id)), query);
	}
	if (resource === 'movements' && method === 'GET') return paged(own(movements), query);
	if (resource === 'alerts') {
		if (id === 'config' && method === 'POST') return createConfig(user, body);
		if (id === 'config' && method === 'GET') return json(200, own([...configs.values()]));
		if (id === 'config' && method === 'DELETE' && sub) {
			const config = configs.get(sub);
			if (!config || config.tenantId !== user.tenantId)
				throw new SimError(404, null, 'Config not found');
			configs.delete(sub);
			publish(user.tenantId, 'config');
			return json(204, null);
		}
		if (id === 'history' && method === 'GET') return paged(own(alerts), query);
	}
	if (resource === 'events' && id === 'ticket' && method === 'POST') {
		const ticket = crypto.randomUUID();
		tickets.set(ticket, user.tenantId);
		return json(200, { ticket });
	}
	throw new SimError(404, null, 'Not found');
}

/**
 * Errors as GlobalExceptionHandler writes them: `{ "error": "..." }`, plus the failing fields
 * for a validation error. A missing or bad token gets 401 with no body (HttpStatusEntryPoint).
 */
export const simulate = simulation((request) => {
	try {
		return route(request);
	} catch (error) {
		if (error instanceof ValidationError)
			return json(400, { error: 'Validation failed', fields: error.fields });
		if (error instanceof SimError && error.status === 401 && !error.message) return json(401, null);
		throw error;
	}
}, 'error-map');
