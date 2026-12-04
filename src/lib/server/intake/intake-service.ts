import type { IncomingEmailRequest, OrderIntakeResponse } from '#lib/types/intake.js';

export function createOrderIntake(email: IncomingEmailRequest): OrderIntakeResponse {
	return {
		id: crypto.randomUUID(),
		messageId: email.messageId,
		status: 'new',
		acceptedAt: new Date().toISOString()
	};
}
