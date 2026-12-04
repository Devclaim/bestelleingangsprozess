<script lang="ts">
	import type { DebugStatusResponse, SupabaseConnection } from '#lib/types/debug.js';
	import { onMount } from 'svelte';

	let status = $state<DebugStatusResponse | null>(null);
	let loading = $state(false);
	let failed = $state(false);

	const connectionMeta: Record<SupabaseConnection, { label: string; dot: string }> = {
		connected: { label: 'Verbunden', dot: 'bg-emerald-400' },
		not_configured: { label: 'Nicht konfiguriert', dot: 'bg-slate-500' },
		unreachable: { label: 'Nicht erreichbar', dot: 'bg-red-400' }
	};

	async function refresh() {
		loading = true;
		failed = false;
		try {
			const res = await fetch('/api/debug/status');
			status = res.ok ? await res.json() : null;
			failed = !res.ok;
		} catch {
			failed = true;
		} finally {
			loading = false;
		}
	}

	onMount(refresh);
</script>

{#snippet row(label: string, value: string, dot: string, detail: string | null)}
	<div class="flex items-center justify-between gap-3 py-2.5">
		<span class="text-slate-400">{label}</span>
		<span class="text-right">
			<span class="inline-flex items-center gap-2 font-medium">
				<span class={['size-2 rounded-full', dot]} aria-hidden="true"></span>
				{value}
			</span>
			{#if detail}<span class="block text-xs text-slate-500">{detail}</span>{/if}
		</span>
	</div>
{/snippet}

<div class="text-sm">
	<div class="divide-y divide-slate-800">
		{#if status}
			{@const supabase = status.supabase}
			{@render row(
				'Supabase',
				connectionMeta[supabase.connection].label,
				connectionMeta[supabase.connection].dot,
				supabase.connection === 'connected'
					? `${supabase.host} · ${supabase.latencyMs} ms`
					: supabase.detail
			)}
		{:else}
			{@render row(
				'Supabase',
				failed ? 'Prüfung fehlgeschlagen' : 'Wird geprüft …',
				failed ? 'bg-red-400' : 'bg-slate-500',
				null
			)}
		{/if}
		<!-- TODO(supabase): read from the session once auth is in place. -->
		{@render row('Anmeldung', 'Nicht angemeldet', 'bg-slate-500', null)}
	</div>

	<button
		type="button"
		onclick={refresh}
		disabled={loading}
		class="mt-3 text-xs font-medium text-blue-400 hover:text-blue-300 disabled:opacity-50"
	>
		{loading ? 'Prüfe …' : 'Erneut prüfen'}
	</button>
</div>
