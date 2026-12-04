// Client for the extraction (AI) service. Knows only URL, key and contract, not that it is a mock.
import { EXTRACTION_API_KEY, EXTRACTION_API_URL } from '$app/env/private';
import type {
	ExtractionErrorResponse,
	ExtractionRequest,
	ExtractionResponse
} from '#lib/types/extraction.js';

export type ExtractionResult =
	| { ok: true; data: ExtractionResponse }
	| { ok: false; error: string };

export type ExtractionHealth = 'not_configured' | 'ready' | 'unauthorized' | 'unreachable';

function config() {
	return EXTRACTION_API_URL && EXTRACTION_API_KEY
		? { url: EXTRACTION_API_URL, key: EXTRACTION_API_KEY }
		: null;
}

export async function extractOrders(request: ExtractionRequest): Promise<ExtractionResult> {
	const cfg = config();
	if (!cfg) return { ok: false, error: 'Extraktionsdienst nicht konfiguriert.' };

	try {
		const res = await fetch(cfg.url, {
			method: 'POST',
			headers: { 'content-type': 'application/json', authorization: `Bearer ${cfg.key}` },
			body: JSON.stringify(request),
			signal: AbortSignal.timeout(30_000)
		});
		if (res.ok) return { ok: true, data: (await res.json()) as ExtractionResponse };
		if (res.status === 401) return { ok: false, error: 'API-Key des Extraktionsdienstes ungültig.' };

		const body = (await res.json().catch(() => null)) as ExtractionErrorResponse | null;
		return { ok: false, error: body?.error ?? `Extraktionsdienst antwortet mit HTTP ${res.status}.` };
	} catch {
		return { ok: false, error: 'Extraktionsdienst nicht erreichbar.' };
	}
}

export async function checkExtractionHealth(): Promise<ExtractionHealth> {
	const cfg = config();
	if (!cfg) return 'not_configured';

	try {
		const res = await fetch(cfg.url, {
			headers: { authorization: `Bearer ${cfg.key}` },
			signal: AbortSignal.timeout(5000)
		});
		if (res.ok) return 'ready';
		return res.status === 401 ? 'unauthorized' : 'unreachable';
	} catch {
		return 'unreachable';
	}
}
