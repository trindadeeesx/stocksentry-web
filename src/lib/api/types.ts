// The parts of the stocksentry contract (its OpenAPI document) that this front-end uses.
// Field names and enum values are exactly the API's.

export type Unit = 'UN' | 'KG' | 'L' | 'CX';
export type MovementType = 'ENTRY' | 'EXIT' | 'ADJUSTMENT';
export type AlertType = 'EMAIL' | 'PUSH';

export interface AuthResponse {
	token: string;
	email: string;
	role: string;
	tenantId: string;
}

export interface ProductResponse {
	id: string;
	name: string;
	sku: string;
	unit: Unit;
	currentStock: number;
	minStock: number;
	active: boolean;
	critical: boolean;
	createdAt: string;
}

export interface MovementResponse {
	id: string;
	productId: string;
	productName: string;
	type: MovementType;
	quantity: number;
	stockBefore: number;
	stockAfter: number;
	reason: string | null;
	performedBy: string;
	createdAt: string;
}

export interface AlertConfigResponse {
	id: string;
	type: AlertType;
	destination: string;
	active: boolean;
}

export interface AlertResponse {
	id: string;
	productName: string;
	type: AlertType;
	destination: string;
	status: 'SENT' | 'FAILED';
	triggeredAt: string;
}

/** Spring Data's PagedModel, as stocksentry returns its pages. */
export interface PagedModel<T> {
	content: T[];
	page: { size: number; number: number; totalElements: number; totalPages: number };
}
