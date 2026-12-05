import { defineEnvVars } from '@sveltejs/kit/env';

// All Supabase values are server-only: the browser never talks to Supabase directly.
// Optional so the app starts without Supabase; the debug status shows what is missing.
const optional = (value: string | undefined) => (value?.trim() ? value.trim() : undefined);

export const variables = defineEnvVars({
	SUPABASE_URL: {
		description: 'Project URL of the Supabase project, e.g. https://xyz.supabase.co',
		schema: optional
	},
	SUPABASE_PUBLISHABLE_KEY: {
		description: 'Publishable key; used with the user session, RLS applies',
		schema: optional
	},
	EXTRACTION_API_URL: {
		description: 'URL of the extraction (AI) service; in the PoC the simulated /api/mock/extraction',
		schema: optional
	},
	EXTRACTION_API_KEY: {
		description: 'API key for the extraction service',
		schema: optional
	},
		ERP_API_URL: {
		description: 'URL of the ERP order interface; in the PoC the simulated /api/mock/erp',
		schema: optional
	},
	ERP_API_KEY: {
		description: 'API key for the ERP interface',
		schema: optional
	},
	DEMO_MODE: {
		description: 'true shows the debug window outside of dev mode (signed-in users only)',
		schema: (value: string | undefined) => value?.trim() === 'true'
	},
	SUPABASE_SECRET_KEY: {
		description: 'Secret key; bypasses RLS. Only used by the intake API',
		schema: optional
	}
});
