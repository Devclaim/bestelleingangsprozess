<script lang="ts">
	type Props = {
		label: string;
		value: string | number;
		hint?: string;
		tone?: 'default' | 'warning' | 'danger';
	};

	let { label, value, hint, tone = 'default' }: Props = $props();

	const valueTones = {
		default: 'text-slate-100',
		warning: 'text-amber-400',
		danger: 'text-red-400'
	};
</script>

<div class="rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-sm shadow-black/20">
	<p class="text-sm font-medium text-slate-400">{label}</p>
	<p class={['mt-2 text-3xl font-bold tracking-tight tabular-nums', valueTones[tone]]}>{value}</p>
	{#if hint}<p class="mt-1 text-sm text-slate-400">{hint}</p>{/if}
</div>
