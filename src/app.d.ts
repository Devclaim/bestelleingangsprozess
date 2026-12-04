// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
import type { SessionUser } from '#lib/types/auth.js';
import type { SupabaseClient } from '@supabase/supabase-js';

declare global {
	namespace App {
		// interface Error {}
		interface Locals {
			/** Supabase client acting as the current user (RLS applies), or null if not configured. */
			supabase: SupabaseClient | null;
			/** Signed-in user, or null. Set in hooks.server.ts for every request. */
			user: SessionUser | null;
		}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
