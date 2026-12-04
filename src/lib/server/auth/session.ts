import type { SessionUser } from '#lib/types/auth.js';
import type { RequestEvent } from '@sveltejs/kit';

/**
 * Resolves the signed-in user for a request.
 *
 * TODO(supabase): create a server client with @supabase/ssr from the request cookies
 * and return the user from supabase.auth.getUser(). Until then nobody is signed in,
 * so every protected page redirects to /login.
 */
export async function getSessionUser(_event: RequestEvent): Promise<SessionUser | null> {
	return null;
}
