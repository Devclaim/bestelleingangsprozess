export type SupabaseConnection = 'not_configured' | 'connected' | 'unreachable';

/** Database check with the secret key: is it set and are the tables there? */
export type DatabaseState = 'ready' | 'secret_key_missing' | 'tables_missing' | 'error';

export interface DebugStatusResponse {
	supabase: {
		connection: SupabaseConnection;
		host: string | null;
		latencyMs: number | null;
		detail: string | null;
	};
	database: DatabaseState;
	/** Error from Supabase when database is 'error' (shown on hover). */
	databaseDetail: string | null;
	/** Email of the signed-in user, or null. */
	userEmail: string | null;
	checkedAt: string;
}
