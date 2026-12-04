// Simulated ERP order interface. Behaves like an external API: requires a Bearer key.
import { ERP_API_KEY } from '$app/env/private';
import { MOCK_ERP_LATENCY_MS, mockErpTransfer } from '#lib/mock/erp-mock.js';
import type { ErpErrorResponse, ErpTransferRequest } from '#lib/types/erp.js';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

function isAuthorized(request: Request): boolean {
	return !!ERP_API_KEY && request.headers.get('authorization') === `Bearer ${ERP_API_KEY}`;
}

function unauthorized() {
	return json({ error: 'Invalid API key.' } satisfies ErpErrorResponse, { status: 401 });
}

/** Health check: is the service up and is the key accepted? */
export const GET: RequestHandler = ({ request }) => {
	if (!isAuthorized(request)) return unauthorized();
	return json({ status: 'ok' });
};

export const POST: RequestHandler = async ({ request }) => {
	if (!isAuthorized(request)) return unauthorized();

	const body = (await request.json()) as ErpTransferRequest;
	await new Promise((resolve) => setTimeout(resolve, MOCK_ERP_LATENCY_MS));

	const result = mockErpTransfer(body);
	return result.ok
		? json(result.response)
		: json({ error: result.error } satisfies ErpErrorResponse, { status: 503 });
};
