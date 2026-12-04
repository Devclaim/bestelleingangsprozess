import { getIntake } from '#lib/server/intake/intake-repository.js';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const load: PageServerLoad = async ({ locals, params }) => {
	if (!locals.supabase) error(503, 'Supabase ist nicht konfiguriert');
	// Invalid ids would otherwise make Postgres throw instead of returning nothing.
	if (!UUID.test(params.id)) error(404, 'Eingang nicht gefunden');

	const intake = await getIntake(locals.supabase, params.id);
	if (!intake) error(404, 'Eingang nicht gefunden');
	return { intake };
};
