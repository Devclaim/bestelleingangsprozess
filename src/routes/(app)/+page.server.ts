import { listIntakes } from '#lib/server/intake/intake-repository.js';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.supabase) error(503, 'Supabase ist nicht konfiguriert');
	return { intakes: await listIntakes(locals.supabase) };
};
