// Simulated ERP: accepts orders and returns ERP IDs. Order numbers listed here fail on purpose.
import type { ErpTransferRequest, ErpTransferResponse } from '#lib/types/erp.js';

export const MOCK_ERP_LATENCY_MS = 1000;

/** Orders with these numbers simulate an ERP outage (see fixture "ERP nicht erreichbar"). */
const FAILING_ORDER_NUMBERS = new Set(['3301']);

export type MockErpResult = { ok: true; response: ErpTransferResponse } | { ok: false; error: string };

/** Same local order ID → same ERP ID, so repeated transfers create no duplicates. */
function erpIdFor(orderId: string): string {
	return `ERP-${orderId.replaceAll('-', '').slice(0, 8).toUpperCase()}`;
}

export function mockErpTransfer(request: ErpTransferRequest): MockErpResult {
	if (request.orders.some((order) => FAILING_ORDER_NUMBERS.has(order.orderNumber))) {
		return { ok: false, error: 'ERP-Schnittstelle nicht erreichbar (Timeout).' };
	}

	return {
		ok: true,
		response: {
			orders: request.orders.map((order) => ({ orderId: order.orderId, erpId: erpIdFor(order.orderId) }))
		}
	};
}
