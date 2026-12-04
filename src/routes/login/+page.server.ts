import { safeRedirectTarget } from '#lib/server/auth/redirect.js';
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => {
	const redirectTo = safeRedirectTarget(url.searchParams.get('redirectTo'));
	if (locals.user) redirect(303, redirectTo);
	return { redirectTo };
};

export const actions: Actions = {
	default: async ({ request, locals }) => {
		const form = await request.formData();
		const email = String(form.get('email') ?? '').trim();
		const password = String(form.get('password') ?? '');
		const redirectTo = safeRedirectTarget(String(form.get('redirectTo') ?? ''));

		if (!email || !password) {
			return fail(400, { email, error: 'Bitte E-Mail-Adresse und Passwort eingeben.' });
		}
		if (!locals.supabase) {
			return fail(503, { email, error: 'Anmeldung ist nicht verfügbar (Supabase nicht konfiguriert).' });
		}

		// Sets the session cookie (httpOnly) through the server client.
		const { error } = await locals.supabase.auth.signInWithPassword({ email, password });

		if (error?.status === 429) {
			return fail(429, { email, error: 'Zu viele Versuche. Bitte kurz warten.' });
		}
		if (error) {
			// Same message for unknown email and wrong password: does not reveal who has access.
			return fail(400, { email, error: 'E-Mail-Adresse oder Passwort ist falsch.' });
		}

		redirect(303, redirectTo);
	}
};
