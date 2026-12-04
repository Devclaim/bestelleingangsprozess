<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { StatusTone } from '#lib/intake-status.js';

	type Props = { tone?: StatusTone; children: Snippet };

	let { tone = 'neutral', children }: Props = $props();

	const tones: Record<StatusTone, string> = {
		neutral: 'bg-slate-500/10 text-slate-300 ring-slate-500/30',
		info: 'bg-blue-500/10 text-blue-300 ring-blue-500/30',
		warning: 'bg-amber-500/10 text-amber-300 ring-amber-500/30',
		danger: 'bg-red-500/10 text-red-300 ring-red-500/30',
		success: 'bg-emerald-500/10 text-emerald-300 ring-emerald-500/30'
	};
</script>

<span
	class={[
		'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset',
		tones[tone]
	]}
>
	{@render children()}
</span>
