import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

/** Only allow same-site paths as redirect target (no open redirects). */
function safeRedirectTarget(value: string | null): string {
	return value && value.startsWith('/') && !value.startsWith('//') ? value : '/';
}

export const load: PageServerLoad = ({ locals, url }) => {
	const redirectTo = safeRedirectTarget(url.searchParams.get('redirectTo'));
	if (locals.user) redirect(303, redirectTo);
	return { redirectTo };
};
