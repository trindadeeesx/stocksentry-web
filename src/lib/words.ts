// What the warehouse team reads: plain Portuguese for every answer of the API.
import { ApiFailure } from './api/client';
import type { MovementType, Unit } from './api/types';

const explanations: Record<string, string> = {
	'Product not found': 'Esse produto não existe nesta empresa.',
	'SKU already exists for this tenant': 'Já existe um produto com esse código.',
	'Validation failed': 'Preencha todos os campos. Quantidade e mínimo precisam ser números.',
};

export function explain(error: unknown): string {
	if (!(error instanceof ApiFailure)) return 'Algo deu errado no navegador. Recarregue a página.';
	if (error.status === 0) return 'A simulação falhou. Recarregue a página.';
	if (error.status === 401) return 'A sessão expirou. Recarregue a página.';
	return (
		(error.detail && explanations[error.detail]) ?? 'O sistema recusou o pedido. Tente de novo.'
	);
}

export const unitLabel: Record<Unit, string> = { UN: 'un', KG: 'kg', L: 'L', CX: 'cx' };

export const movementLabel: Record<MovementType, string> = {
	ENTRY: 'Entrada',
	EXIT: 'Saída',
	ADJUSTMENT: 'Contagem',
};

const number = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 });

export function amount(value: number): string {
	return number.format(value);
}

export function quantity(value: number, unit?: Unit): string {
	return unit ? `${number.format(value)} ${unitLabel[unit]}` : number.format(value);
}

export function parseNumber(value: string): number {
	const clean = value.replace(/[^\d,.-]/g, '');
	if (!clean) return Number.NaN;
	return Number(clean.includes(',') ? clean.replace(/\./g, '').replace(',', '.') : clean);
}

const time = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' });

/** The API sends LocalDateTime (São Paulo time, no offset). */
export function clock(local: string): string {
	return time.format(new Date(local));
}
