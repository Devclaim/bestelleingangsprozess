// Contract of the extraction (AI) service. The PoC uses a simulated endpoint with the same contract.

export interface ExtractionRequest {
	messageId: string;
	subject: string;
	body: string;
	attachments: { fileName: string; contentType: string; size: number }[];
}

export interface ExtractedOrder {
	source: 'email_body' | 'attachment';
	attachmentFileName: string | null;
	customerName: string | null;
	orderNumber: string | null;
	orderDate: string | null;
	deliveryAddress: string | null;
	items: { itemNumber: string | null; description: string | null; quantity: number | null }[];
}

export interface ExtractionResponse {
	orders: ExtractedOrder[];
}

/** Returned with HTTP 422 when the email cannot be read (e.g. unsupported file type). */
export interface ExtractionErrorResponse {
	error: string;
}
