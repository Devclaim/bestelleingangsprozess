import type { OrderIntake } from '#lib/types/intake.js';
import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';

// TODO(supabase): replace with a +page.server.ts that loads the intake by params.id.
export const load: PageLoad = () => {
	const intake = undefined as OrderIntake | undefined;
	if (!intake) error(404, 'Eingang nicht gefunden');
	return { intake };
};
