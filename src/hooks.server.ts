import { getSessionUser } from '#lib/server/auth/session.js';
import type { Handle } from '@sveltejs/kit/hooks';

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.user = await getSessionUser(event);
	return resolve(event);
};
