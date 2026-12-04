export type SupabaseConnection = 'not_configured' | 'connected' | 'unreachable';

export interface DebugStatusResponse {
	supabase: {
		connection: SupabaseConnection;
		host: string | null;
		latencyMs: number | null;
		detail: string | null;
	};
	checkedAt: string;
}
