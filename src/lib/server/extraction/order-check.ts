// Required-field check after extraction (step "Pflichtfelder prüfen" in the process diagram).
import type { ExtractedOrder } from '#lib/types/extraction.js';

/** Returns a short reason per incomplete order; empty when all orders are complete. */
export function findMissingFields(orders: ExtractedOrder[]): string[] {
	return orders.flatMap((order, index) => {
		const missing: string[] = [];
		if (!order.customerName) missing.push('Kunde');
		if (!order.orderNumber) missing.push('Bestellnummer');
		if (order.items.length === 0) missing.push('Positionen');
		if (order.items.some((item) => !item.itemNumber)) missing.push('Artikelnummer');
		if (order.items.some((item) => !item.quantity || item.quantity <= 0)) missing.push('Menge');

		const name = order.orderNumber ? `Bestellung ${order.orderNumber}` : `Bestellung ${index + 1}`;
		return missing.length > 0 ? [`${name}: ${missing.join(', ')} fehlt`] : [];
	});
}
