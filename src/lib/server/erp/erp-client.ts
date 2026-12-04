// Client for the ERP order interface. Knows only URL, key and contract, not that it is a mock.
import { ERP_API_KEY, ERP_API_URL } from '$app/env/private';
import type { ErpErrorResponse, ErpTransferRequest, ErpTransferResponse } from '#lib/types/erp.js';

export type ErpResult = { ok: true; data: ErpTransferResponse } | { ok: false; error: string };

export type ErpHealth = 'not_configured' | 'ready' | 'unauthorized' | 'unreachable';

function config() {
	return ERP_API_URL && ERP_API_KEY ? { url: ERP_API_URL, key: ERP_API_KEY } : null;
}

export async function transferOrders(request: ErpTransferRequest): Promise<ErpResult> {
	const cfg = config();
	if (!cfg) return { ok: false, error: 'ERP-Schnittstelle nicht konfiguriert.' };

	try {
		const res = await fetch(cfg.url, {
			method: 'POST',
			headers: { 'content-type': 'application/json', authorization: `Bearer ${cfg.key}` },
			body: JSON.stringify(request),
			signal: AbortSignal.timeout(30_000)
		});
		if (res.ok) return { ok: true, data: (await res.json()) as ErpTransferResponse };
		if (res.status === 401) return { ok: false, error: 'API-Key der ERP-Schnittstelle ungültig.' };

		const body = (await res.json().catch(() => null)) as ErpErrorResponse | null;
		return { ok: false, error: body?.error ?? `ERP antwortet mit HTTP ${res.status}.` };
	} catch {
		return { ok: false, error: 'ERP-Schnittstelle nicht erreichbar.' };
	}
}

export async function checkErpHealth(): Promise<ErpHealth> {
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
