// Debug tools: deletes all intakes (attachments, orders and history cascade). Used by the debug window.
import { debugEnabled } from '#lib/server/debug.js';
import { createAdminClient } from '#lib/server/supabase/clients.js';
import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const DELETE: RequestHandler = async ({ locals }) => {
	if (!debugEnabled(locals.user)) error(404);
	if (!locals.user) error(401);

	const admin = createAdminClient();
	if (!admin) error(503, 'Datenbank nicht konfiguriert.');

	// Supabase refuses a delete without a filter; this one matches every row.
	const { error: dbError, count } = await admin
		.from('order_intakes')
		.delete({ count: 'exact' })
		.not('id', 'is', null);
	if (dbError) error(500, dbError.message);

	return json({ deleted: count ?? 0 });
};
