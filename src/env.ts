import { defineEnvVars } from '@sveltejs/kit/env';

const optional = (value: string | undefined) => (value?.trim() ? value.trim() : undefined);

export const variables = defineEnvVars({
	PUBLIC_SUPABASE_URL: {
		public: true,
		description: 'Project URL of the Supabase project, e.g. https://xyz.supabase.co',
		schema: optional
	},
	PUBLIC_SUPABASE_PUBLISHABLE_KEY: {
		public: true,
		description: 'Publishable (anon) key of the Supabase project',
		schema: optional
	}
});
