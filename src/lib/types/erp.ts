// Contract of the ERP order interface. The PoC uses a simulated endpoint with the same contract.

export interface ErpTransferRequest {
	/** Local intake ID, sent as reference. */
	intakeId: string;
	orders: {
		/** Local order ID. The ERP must return the same erpId for a repeated request (idempotent). */
		orderId: string;
		customerName: string;
		orderNumber: string;
		orderDate: string | null;
		deliveryAddress: string | null;
		items: { itemNumber: string; description: string | null; quantity: number }[];
	}[];
}

export interface ErpTransferResponse {
	orders: { orderId: string; erpId: string }[];
}

export interface ErpErrorResponse {
	error: string;
}
