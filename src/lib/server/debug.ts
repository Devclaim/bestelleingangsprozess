// The debug window and its endpoints: always in dev mode, otherwise only with DEMO_MODE=true.
import { dev } from '$app/env';
import { DEMO_MODE } from '$app/env/private';
import type { SessionUser } from '#lib/types/auth.js';

/** Outside dev mode only signed-in users get the debug tools. */
export function debugEnabled(user: SessionUser | null): boolean {
	return dev || (DEMO_MODE && !!user);
}
