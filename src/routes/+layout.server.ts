import { debugEnabled } from '#lib/server/debug.js';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals }) => ({
	debug: debugEnabled(locals.user)
});
