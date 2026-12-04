// Simulated AI extraction: answers with the expected orders of the matching email fixture.
import { emailFixtures, type EmailFixture } from '#lib/mock/email-fixtures.js';
import type { ExtractionRequest, ExtractionResponse } from '#lib/types/extraction.js';
import type { IncomingEmailRequest } from '#lib/types/intake.js';

export const MOCK_LATENCY_MS = 1500;

export type MockExtractionResult =
	| { ok: true; response: ExtractionResponse }
	| { ok: false; error: string };

/** Fixtures are recognised by subject and body (the messageId is randomised per send). */
function findFixture(request: ExtractionRequest): EmailFixture | undefined {
	return emailFixtures.find((fixture) => {
		const payload = fixture.payload as Partial<IncomingEmailRequest>;
		return payload.subject === request.subject && payload.body === request.body;
	});
}

const MOCK_DELIVERY_ADDRESS = 'Industriestraße 12, 20095 Hamburg';

export function mockExtract(request: ExtractionRequest): MockExtractionResult {
	const fixture = findFixture(request);
	if (!fixture || fixture.expectedOrders.length === 0) {
		const unsupported = request.attachments.find((a) => a.contentType !== 'application/pdf');
		return {
			ok: false,
			error: unsupported
				? `Dateityp ${unsupported.contentType} wird nicht unterstützt.`
				: 'Keine Bestellung erkannt.'
		};
	}

	return {
		ok: true,
		response: {
			orders: fixture.expectedOrders.map((order) => ({
				source: order.source,
				attachmentFileName: order.fileName ?? null,
				customerName: order.customerName,
				orderNumber: order.orderNumber,
				// Plausible values for the fields the fixtures do not define.
				orderDate: new Date().toISOString().slice(0, 10),
				deliveryAddress: order.customerName ? MOCK_DELIVERY_ADDRESS : null,
				items: [{ itemNumber: order.itemNumber, description: null, quantity: order.quantity }]
			}))
		}
	};
}
