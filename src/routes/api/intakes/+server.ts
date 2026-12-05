// Intake endpoint for incoming emails. Open in the PoC; see "Ausblick" in README.md.
import { dev } from '$app/env';
import { processIntake } from '#lib/server/extraction/process-intake.js';
import { storeIncomingEmail } from '#lib/server/intake/intake-service.js';
import { validateIncomingEmail } from '#lib/server/intake/intake-validation.js';
import { createAdminClient } from '#lib/server/supabase/clients.js';
import type { ApiErrorResponse } from '#lib/types/intake.js';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

function errorResponse(status: number, error: string, details?: string[]) {
	return json({ error, details } satisfies ApiErrorResponse, { status });
}

export const POST: RequestHandler = async ({ request, platform }) => {
	if (!request.headers.get('content-type')?.includes('application/json')) {
		return errorResponse(415, 'Content-Type must be application/json.');
	}

	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return errorResponse(400, 'The request does not contain valid JSON.');
	}

	const result = validateIncomingEmail(body);
	if (!result.success) {
		return errorResponse(400, 'The email data is invalid.', result.errors);
	}

	const supabase = createAdminClient();
	if (!supabase) {
		return errorResponse(503, 'Storage is not configured (SUPABASE_SECRET_KEY missing).');
	}

	const stored = await storeIncomingEmail(supabase, result.data);
	if (!stored.ok) {
		if (stored.reason === 'duplicate') return errorResponse(409, stored.message);
		console.error('Storing intake failed:', stored.message);
		return errorResponse(500, 'The email could not be stored.');
	}

	const processing = processIntake(supabase, stored.intake.id, result.data).catch((error) =>
		console.error('Processing intake failed:', error)
	);
	// Processing continues after the response so the dashboard shows each step.
	// Netlify: waitUntil keeps the function alive until it is done.
	// Other serverless hosts without waitUntil could stop early, so wait there.
	if (platform?.context?.waitUntil) platform.context.waitUntil(processing);
	else if (!dev) await processing;

	return json(stored.intake, { status: 201 });
};
