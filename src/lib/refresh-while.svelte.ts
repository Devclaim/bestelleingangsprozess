import { invalidateAll } from '$app/navigation';

/** Reloads page data every few seconds while `active()` is true (e.g. extraction running). */
export function refreshWhile(active: () => boolean, intervalMs = 2000) {
	$effect(() => {
		if (!active()) return;
		const timer = setInterval(() => invalidateAll(), intervalMs);
		return () => clearInterval(timer);
	});
}
