// Endpoint for the debug window. Only available when the debug tools are enabled.
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '$app/env/private';
import { debugEnabled } from '#lib/server/debug.js';
import { checkErpHealth } from '#lib/server/erp/erp-client.js';
import { checkExtractionHealth } from '#lib/server/extraction/extraction-client.js';
import { createAdminClient } from '#lib/server/supabase/clients.js';
import type { DatabaseState, DebugStatusResponse } from '#lib/types/debug.js';
import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

async function checkSupabase(): Promise<DebugStatusResponse['supabase']> {
	if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
		return { connection: 'not_configured', host: null, latencyMs: null, detail: null };
	}

	let host: string;
	try {
		host = new URL(SUPABASE_URL).host;
	} catch {
		return { connection: 'not_configured', host: null, latencyMs: null, detail: 'URL ungültig' };
	}

	const started = performance.now();
	try {
		const res = await fetch(new URL('/auth/v1/health', SUPABASE_URL), {
			headers: { apikey: SUPABASE_PUBLISHABLE_KEY },
			signal: AbortSignal.timeout(5000)
		});
		const latencyMs = Math.round(performance.now() - started);
		return res.ok
			? { connection: 'connected', host, latencyMs, detail: null }
			: { connection: 'unreachable', host, latencyMs, detail: `HTTP ${res.status}` };
	} catch {
		return { connection: 'unreachable', host, latencyMs: null, detail: 'Keine Antwort' };
	}
}

/** Checks with the secret key that the SQL from SUPABASE.md was run. */
async function checkDatabase(): Promise<{ state: DatabaseState; detail: string | null }> {
	const admin = createAdminClient();
	if (!admin) return { state: 'secret_key_missing', detail: null };

	// No HEAD request here: without a response body supabase-js may not report the error.
	const { error: dbError } = await admin.from('order_intakes').select('id').limit(1);
	if (!dbError) return { state: 'ready', detail: null };
	const detail = [dbError.code, dbError.message].filter(Boolean).join(': ') || 'Unbekannter Fehler';
	// 42P01: Postgres "table does not exist"; PGRST205: not in the API schema cache.
	const missing = dbError.code === '42P01' || dbError.code === 'PGRST205';
	return { state: missing ? 'tables_missing' : 'error', detail };
}

export const GET: RequestHandler = async ({ locals }) => {
	if (!debugEnabled(locals.user)) error(404);

	const [supabase, database, extraction, erp] = await Promise.all([
		checkSupabase(),
		checkDatabase(),
		checkExtractionHealth(),
		checkErpHealth()
	]);

	return json({
		supabase,
		database: database.state,
		databaseDetail: database.detail,
		extraction,
		erp,
		userEmail: locals.user?.email ?? null,
		checkedAt: new Date().toISOString()
	} satisfies DebugStatusResponse);
};
