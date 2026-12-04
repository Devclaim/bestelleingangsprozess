import type { EmailAttachment, IncomingEmailRequest } from '#lib/types/intake.js';

type ValidationResult =
	| { success: true; data: IncomingEmailRequest }
	| { success: false; errors: string[] };

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
	return typeof value === 'string' && value.trim().length > 0;
}

function isEmail(value: unknown): value is string {
	return isNonEmptyString(value) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function parseAttachment(value: unknown, index: number, errors: string[]): EmailAttachment | null {
	if (!isRecord(value)) {
		errors.push(`attachments[${index}] must be an object.`);
		return null;
	}

	if (!isNonEmptyString(value.fileName)) {
		errors.push(`attachments[${index}].fileName is required.`);
	}

	if (!isNonEmptyString(value.contentType)) {
		errors.push(`attachments[${index}].contentType is required.`);
	}

	if (typeof value.size !== 'number' || !Number.isInteger(value.size) || value.size < 0) {
		errors.push(`attachments[${index}].size must be a non-negative integer.`);
	}

	if (
		!isNonEmptyString(value.fileName) ||
		!isNonEmptyString(value.contentType) ||
		typeof value.size !== 'number' ||
		!Number.isInteger(value.size) ||
		value.size < 0
	) {
		return null;
	}

	return {
		fileName: value.fileName,
		contentType: value.contentType,
		size: value.size
	};
}

export function validateIncomingEmail(value: unknown): ValidationResult {
	if (!isRecord(value)) {
		return { success: false, errors: ['The request body must be a JSON object.'] };
	}

	const errors: string[] = [];

	if (!isNonEmptyString(value.messageId)) errors.push('messageId is required.');
	if (!isEmail(value.sender)) errors.push('sender must be a valid email address.');
	if (!isEmail(value.recipient)) errors.push('recipient must be a valid email address.');
	if (!isNonEmptyString(value.subject)) errors.push('subject is required.');
	if (typeof value.body !== 'string') errors.push('body must be a string.');

	if (!isNonEmptyString(value.receivedAt) || Number.isNaN(Date.parse(value.receivedAt))) {
		errors.push('receivedAt must be a valid ISO timestamp.');
	}

	const attachments: EmailAttachment[] = [];
	if (!Array.isArray(value.attachments)) {
		errors.push('attachments must be an array.');
	} else {
		value.attachments.forEach((attachment, index) => {
			const parsed = parseAttachment(attachment, index, errors);
			if (parsed) attachments.push(parsed);
		});
	}

	if (
		typeof value.body === 'string' &&
		value.body.trim().length === 0 &&
		Array.isArray(value.attachments) &&
		value.attachments.length === 0
	) {
		errors.push('The email must contain a body or at least one attachment.');
	}

	if (errors.length > 0) {
		return { success: false, errors };
	}

	return {
		success: true,
		data: {
			messageId: value.messageId as string,
			sender: value.sender as string,
			recipient: value.recipient as string,
			subject: value.subject as string,
			receivedAt: value.receivedAt as string,
			body: value.body as string,
			attachments
		}
	};
}
