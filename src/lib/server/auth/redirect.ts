/** Only allow same-site paths as redirect target (no open redirects). */
export function safeRedirectTarget(value: string | null | undefined): string {
	return value && value.startsWith('/') && !value.startsWith('//') ? value : '/';
}
