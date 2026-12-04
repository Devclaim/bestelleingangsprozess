// --- API contract: POST /api/intakes ---

export interface EmailAttachment {
	fileName: string;
	contentType: string;
	size: number;
}

export interface IncomingEmailRequest {
	messageId: string;
	sender: string;
	recipient: string;
	subject: string;
	receivedAt: string;
	body: string;
	attachments: EmailAttachment[];
}

export interface OrderIntakeResponse {
	id: string;
	messageId: string;
	status: 'new';
	acceptedAt: string;
}

export interface ApiErrorResponse {
	error: string;
	details?: string[];
}

// --- Domain model (mirrors the Supabase tables in SUPABASE.md) ---

export const intakeStatuses = [
	'new',
	'extracting',
	'transferring',
	'clarification',
	'extraction_failed',
	'transfer_failed',
	'transferred'
] as const;

export type IntakeStatus = (typeof intakeStatuses)[number];

export type OrderSource = 'email_body' | 'attachment';

export interface OrderItem {
	itemNumber: string | null;
	description: string | null;
	quantity: number | null;
}

export interface Order {
	id: string;
	source: OrderSource;
	attachmentFileName: string | null;
	customerName: string | null;
	orderNumber: string | null;
	orderDate: string | null;
	deliveryAddress: string | null;
	erpId: string | null;
	items: OrderItem[];
}

export interface StatusChange {
	statusBefore: IntakeStatus | null;
	statusAfter: IntakeStatus;
	reason: string | null;
	changedBy: string | null;
	createdAt: string;
}

export interface OrderIntake {
	id: string;
	messageId: string;
	sender: string;
	recipient: string;
	subject: string;
	body: string;
	receivedAt: string;
	status: IntakeStatus;
	errorReason: string | null;
	attachments: EmailAttachment[];
	orders: Order[];
	history: StatusChange[];
}
