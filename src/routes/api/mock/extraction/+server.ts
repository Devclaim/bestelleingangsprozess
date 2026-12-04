// Simulated AI extraction service. Behaves like an external API: requires a Bearer key.
import { EXTRACTION_API_KEY } from '$app/env/private';
import { MOCK_LATENCY_MS, mockExtract } from '#lib/mock/extraction-mock.js';
import type { ExtractionErrorResponse, ExtractionRequest } from '#lib/types/extraction.js';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

function isAuthorized(request: Request): boolean {
	return !!EXTRACTION_API_KEY && request.headers.get('authorization') === `Bearer ${EXTRACTION_API_KEY}`;
}

function unauthorized() {
	return json({ error: 'Invalid API key.' } satisfies ExtractionErrorResponse, { status: 401 });
}

/** Health check: is the service up and is the key accepted? */
export const GET: RequestHandler = ({ request }) => {
	if (!isAuthorized(request)) return unauthorized();
	return json({ status: 'ok' });
};

export const POST: RequestHandler = async ({ request }) => {
	if (!isAuthorized(request)) return unauthorized();

	const body = (await request.json()) as ExtractionRequest;
	await new Promise((resolve) => setTimeout(resolve, MOCK_LATENCY_MS));

	const result = mockExtract(body);
	return result.ok
		? json(result.response)
		: json({ error: result.error } satisfies ExtractionErrorResponse, { status: 422 });
};
