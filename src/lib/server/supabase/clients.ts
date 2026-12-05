// Server-only Supabase clients. The browser never talks to Supabase directly.
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY, SUPABASE_URL } from '$app/env/private';
import { createServerClient, type SetAllCookies } from '@supabase/ssr';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Cookies } from '@sveltejs/kit';

/**
 * Client acting as the signed-in user (session from cookies). RLS applies.
 * Returns null when Supabase is not configured.
 */
export function createUserClient(cookies: Cookies): SupabaseClient | null {
	if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) return null;

	return createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
		cookies: {
			getAll: () => cookies.getAll(),
			setAll: (cookiesToSet: Parameters<SetAllCookies>[0]) => {
				// httpOnly: only the server reads the session, so scripts in the browser can't.
				for (const { name, value, options } of cookiesToSet) {
					cookies.set(name, value, { ...options, path: '/', httpOnly: true });
				}
			}
		}
	});
}

/**
 * Client with the secret key. Bypasses RLS: use only for trusted server tasks
 * such as storing incoming emails. Returns null when the secret key is missing.
 */
export function createAdminClient(): SupabaseClient | null {
	if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) return null;

	return createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
		auth: { persistSession: false, autoRefreshToken: false }
	});
}
