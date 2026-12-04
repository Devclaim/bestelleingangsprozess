// Dev-only endpoint for the debug window. Not available in production builds.
import { dev } from '$app/env';
import { PUBLIC_SUPABASE_PUBLISHABLE_KEY, PUBLIC_SUPABASE_URL } from '$app/env/public';
import type { DebugStatusResponse } from '#lib/types/debug.js';
import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

async function checkSupabase(): Promise<DebugStatusResponse['supabase']> {
	if (!PUBLIC_SUPABASE_URL || !PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
		return { connection: 'not_configured', host: null, latencyMs: null, detail: null };
	}

	let host: string;
	try {
		host = new URL(PUBLIC_SUPABASE_URL).host;
	} catch {
		return { connection: 'not_configured', host: null, latencyMs: null, detail: 'URL ungültig' };
	}

	const started = performance.now();
	try {
		const res = await fetch(new URL('/auth/v1/health', PUBLIC_SUPABASE_URL), {
			headers: { apikey: PUBLIC_SUPABASE_PUBLISHABLE_KEY },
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

export const GET: RequestHandler = async () => {
	if (!dev) error(404);

	return json({
		supabase: await checkSupabase(),
		checkedAt: new Date().toISOString()
	} satisfies DebugStatusResponse);
};
