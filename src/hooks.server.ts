import { createUserClient } from '#lib/server/supabase/clients.js';
import type { Handle } from '@sveltejs/kit/hooks';

export const handle: Handle = async ({ event, resolve }) => {
	const supabase = createUserClient(event.cookies);
	event.locals.supabase = supabase;
	event.locals.user = null;

	if (supabase) {
		// getUser() validates the session with Supabase instead of trusting the cookie.
		const { data } = await supabase.auth.getUser();
		if (data.user) {
			event.locals.user = { id: data.user.id, email: data.user.email ?? '' };
		}
	}

	return resolve(event);
};
