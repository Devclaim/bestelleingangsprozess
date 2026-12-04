import { createOrderIntake } from '#lib/server/intake/intake-service.js';
import { validateIncomingEmail } from '#lib/server/intake/intake-validation.js';
import type { ApiErrorResponse } from '#lib/types/intake.js';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request }) => {
	if (!request.headers.get('content-type')?.includes('application/json')) {
		return json(
			{ error: 'Content-Type must be application/json.' } satisfies ApiErrorResponse,
			{ status: 415 }
		);
	}

	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return json(
			{ error: 'The request does not contain valid JSON.' } satisfies ApiErrorResponse,
			{ status: 400 }
		);
	}

	const result = validateIncomingEmail(body);
	if (!result.success) {
		return json(
			{
				error: 'The email data is invalid.',
				details: result.errors
			} satisfies ApiErrorResponse,
			{ status: 400 }
		);
	}

	const intake = createOrderIntake(result.data);
	return json(intake, { status: 201 });
};
