import type { IncomingEmailRequest } from '#lib/types/intake.js';

export interface ExpectedMockOrder {
	source: 'email_body' | 'attachment';
	fileName?: string;
	customerName: string | null;
	orderNumber: string | null;
	itemNumber: string | null;
	quantity: number | null;
}

export interface EmailFixture {
	id: string;
	title: string;
	description: string;
	expectedHttpStatus: 201 | 400;
	expectedFutureStatus?: 'transferred' | 'transfer_failed' | 'clarification' | 'extraction_failed';
	payload: unknown;
	expectedOrders: ExpectedMockOrder[];
}

const baseEmail: IncomingEmailRequest = {
	messageId: 'mock-bestellung-4711@example.test',
	sender: 'einkauf@beispielkunde.de',
	recipient: 'bestellungen@handels-gmbh.de',
	subject: 'Bestellung 4711',
	receivedAt: '2026-12-04T10:30:00.000Z',
	body: 'Guten Tag, anbei erhalten Sie unsere Bestellung 4711.',
	attachments: [
		{
			fileName: 'bestellung-4711.pdf',
			contentType: 'application/pdf',
			size: 124000
		}
	]
};

function email(overrides: Partial<IncomingEmailRequest>): IncomingEmailRequest {
	return { ...baseEmail, ...overrides };
}

export const emailFixtures: EmailFixture[] = [
	{
		id: 'standard',
		title: 'Standardbestellung',
		description: 'Eine vollständige Bestellung in einem PDF-Anhang.',
		expectedHttpStatus: 201,
		expectedFutureStatus: 'transferred',
		payload: baseEmail,
		expectedOrders: [
			{
				source: 'attachment',
				fileName: 'bestellung-4711.pdf',
				customerName: 'Beispielkunde GmbH',
				orderNumber: '4711',
				itemNumber: 'ART-1001',
				quantity: 12
			}
		]
	},
	{
		id: 'body-only',
		title: 'Bestellung im E-Mail-Text',
		description: 'Kein Anhang; alle Bestelldaten stehen direkt im Text.',
		expectedHttpStatus: 201,
		expectedFutureStatus: 'transferred',
		payload: email({
			messageId: 'mock-email-text-5001@example.test',
			subject: 'Bestellung 5001 ohne Anhang',
			body: 'Bestellung 5001, Kunde Textilhandel GmbH, Artikel ART-2002, Menge 4.',
			attachments: []
		}),
		expectedOrders: [
			{
				source: 'email_body',
				customerName: 'Textilhandel GmbH',
				orderNumber: '5001',
				itemNumber: 'ART-2002',
				quantity: 4
			}
		]
	},
	{
		id: 'two-attachments',
		title: 'Zwei Bestellungen in zwei Anhängen',
		description: 'Jeder PDF-Anhang enthält eine eigenständige Bestellung.',
		expectedHttpStatus: 201,
		expectedFutureStatus: 'transferred',
		payload: email({
			messageId: 'mock-zwei-attachments@example.test',
			subject: 'Bestellungen 6001 und 6002',
			body: 'Anbei senden wir Ihnen zwei separate Bestellungen.',
			attachments: [
				{ fileName: 'bestellung-6001.pdf', contentType: 'application/pdf', size: 98000 },
				{ fileName: 'bestellung-6002.pdf', contentType: 'application/pdf', size: 103000 }
			]
		}),
		expectedOrders: [
			{
				source: 'attachment',
				fileName: 'bestellung-6001.pdf',
				customerName: 'Nordhandel GmbH',
				orderNumber: '6001',
				itemNumber: 'ART-3001',
				quantity: 5
			},
			{
				source: 'attachment',
				fileName: 'bestellung-6002.pdf',
				customerName: 'Nordhandel GmbH',
				orderNumber: '6002',
				itemNumber: 'ART-3002',
				quantity: 9
			}
		]
	},
	{
		id: 'combined-attachment',
		title: 'Zwei Bestellungen in einem Anhang',
		description: 'Ein Sammel-PDF enthält zwei getrennte Bestellungen.',
		expectedHttpStatus: 201,
		expectedFutureStatus: 'transferred',
		payload: email({
			messageId: 'mock-sammelanhang@example.test',
			subject: 'Sammeldatei Bestellungen 7001 und 7002',
			body: 'Die angehängte Datei enthält zwei Bestellungen.',
			attachments: [
				{ fileName: 'sammelbestellungen-7001-7002.pdf', contentType: 'application/pdf', size: 240000 }
			]
		}),
		expectedOrders: [
			{
				source: 'attachment',
				fileName: 'sammelbestellungen-7001-7002.pdf',
				customerName: 'Südwaren AG',
				orderNumber: '7001',
				itemNumber: 'ART-4001',
				quantity: 2
			},
			{
				source: 'attachment',
				fileName: 'sammelbestellungen-7001-7002.pdf',
				customerName: 'Südwaren AG',
				orderNumber: '7002',
				itemNumber: 'ART-4002',
				quantity: 7
			}
		]
	},
	{
		id: 'body-and-attachment',
		title: 'Bestellungen in Text und Anhang',
		description: 'Eine Bestellung steht im E-Mail-Text, eine weitere im PDF.',
		expectedHttpStatus: 201,
		expectedFutureStatus: 'transferred',
		payload: email({
			messageId: 'mock-text-und-anhang@example.test',
			subject: 'Bestellungen 8001 und 8002',
			body: 'Bestellung 8001: Westmarkt GmbH, Artikel ART-5001, Menge 3. Bestellung 8002 ist im Anhang.',
			attachments: [
				{ fileName: 'bestellung-8002.pdf', contentType: 'application/pdf', size: 112000 }
			]
		}),
		expectedOrders: [
			{
				source: 'email_body',
				customerName: 'Westmarkt GmbH',
				orderNumber: '8001',
				itemNumber: 'ART-5001',
				quantity: 3
			},
			{
				source: 'attachment',
				fileName: 'bestellung-8002.pdf',
				customerName: 'Westmarkt GmbH',
				orderNumber: '8002',
				itemNumber: 'ART-5002',
				quantity: 6
			}
		]
	},
	{
		id: 'incomplete-order',
		title: 'Unvollständige Bestelldaten',
		description: 'Die E-Mail ist technisch gültig, aber Kunde und Menge fehlen in der Bestellung.',
		expectedHttpStatus: 201,
		expectedFutureStatus: 'clarification',
		payload: email({
			messageId: 'mock-unvollstaendig@example.test',
			subject: 'Unvollständige Bestellung 9001',
			body: 'Bitte liefern Sie Artikel ART-6001. Weitere Angaben folgen.',
			attachments: []
		}),
		expectedOrders: [
			{
				source: 'email_body',
				customerName: null,
				orderNumber: '9001',
				itemNumber: 'ART-6001',
				quantity: null
			}
		]
	},
	{
		id: 'erp-unavailable',
		title: 'ERP nicht erreichbar',
		description: 'Vollständige Bestellung, die simulierte ERP-Schnittstelle antwortet aber mit einem Fehler.',
		expectedHttpStatus: 201,
		expectedFutureStatus: 'transfer_failed',
		payload: email({
			messageId: 'mock-erp-fehler-3301@example.test',
			subject: 'Bestellung 3301',
			body: 'Bestellung 3301, Kunde Bürobedarf Nord GmbH, Artikel ART-3301, Menge 20.',
			attachments: []
		}),
		expectedOrders: [
			{
				source: 'email_body',
				customerName: 'Bürobedarf Nord GmbH',
				orderNumber: '3301',
				itemNumber: 'ART-3301',
				quantity: 20
			}
		]
	},
	{
		id: 'unsupported-attachment',
		title: 'Nicht unterstützter Anhang',
		description: 'Die E-Mail ist gültig, der ZIP-Anhang kann später aber nicht extrahiert werden.',
		expectedHttpStatus: 201,
		expectedFutureStatus: 'extraction_failed',
		payload: email({
			messageId: 'mock-zip-anhang@example.test',
			subject: 'Bestellung als ZIP-Datei',
			body: 'Die Bestellung befindet sich im Anhang.',
			attachments: [{ fileName: 'bestellung.zip', contentType: 'application/zip', size: 84000 }]
		}),
		expectedOrders: []
	},
	{
		id: 'missing-subject',
		title: 'Fehlender Betreff',
		description: 'Technisch ungültige E-Mail ohne Betreff.',
		expectedHttpStatus: 400,
		payload: email({ messageId: 'mock-ohne-subject@example.test', subject: '' }),
		expectedOrders: []
	},
	{
		id: 'missing-sender',
		title: 'Fehlender Absender',
		description: 'Technisch ungültige E-Mail ohne Absenderadresse.',
		expectedHttpStatus: 400,
		payload: email({ messageId: 'mock-ohne-sender@example.test', sender: '' }),
		expectedOrders: []
	},
	{
		id: 'invalid-attachment',
		title: 'Ungültige Anhang-Metadaten',
		description: 'Der Anhang hat keinen Dateityp und eine negative Größe.',
		expectedHttpStatus: 400,
		payload: email({
			messageId: 'mock-ungueltiger-anhang@example.test',
			attachments: [{ fileName: 'bestellung.pdf', contentType: '', size: -1 }]
		}),
		expectedOrders: []
	},
	{
		id: 'empty-email',
		title: 'Leere E-Mail',
		description: 'Weder E-Mail-Text noch Anhänge enthalten eine mögliche Bestellung.',
		expectedHttpStatus: 400,
		payload: email({
			messageId: 'mock-leer@example.test',
			subject: 'Leere Nachricht',
			body: '',
			attachments: []
		}),
		expectedOrders: []
	}
];
