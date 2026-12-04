<script lang="ts">
	import type {
		DatabaseState,
		DebugStatusResponse,
		ServiceHealth,
		SupabaseConnection
	} from '#lib/types/debug.js';
	import { onMount } from 'svelte';

	type Meta = { label: string; dot: string };

	let status = $state<DebugStatusResponse | null>(null);
	let loading = $state(false);
	let failed = $state(false);

	const connectionMeta: Record<SupabaseConnection, Meta> = {
		connected: { label: 'Verbunden', dot: 'bg-emerald-400' },
		not_configured: { label: 'Nicht konfiguriert', dot: 'bg-slate-500' },
		unreachable: { label: 'Nicht erreichbar', dot: 'bg-red-400' }
	};

	const databaseMeta: Record<DatabaseState, Meta> = {
		ready: { label: 'Eingerichtet', dot: 'bg-emerald-400' },
		secret_key_missing: { label: 'Secret Key fehlt', dot: 'bg-slate-500' },
		tables_missing: { label: 'Tabellen fehlen', dot: 'bg-amber-400' },
		error: { label: 'Fehler', dot: 'bg-red-400' }
	};

	const serviceMeta: Record<ServiceHealth, Meta> = {
		ready: { label: 'Bereit', dot: 'bg-emerald-400' },
		not_configured: { label: 'Nicht konfiguriert', dot: 'bg-slate-500' },
		unauthorized: { label: 'Key ungültig', dot: 'bg-red-400' },
		unreachable: { label: 'Nicht erreichbar', dot: 'bg-red-400' }
	};

	const pending: Meta = { label: 'Wird geprüft …', dot: 'bg-slate-500' };
	const unknown: Meta = { label: 'Prüfung fehlgeschlagen', dot: 'bg-red-400' };

	let fallback = $derived(failed ? unknown : pending);
	let connection = $derived(status ? connectionMeta[status.supabase.connection] : fallback);
	let database = $derived(status ? databaseMeta[status.database] : fallback);
	let extraction = $derived(status ? serviceMeta[status.extraction] : fallback);
	let erp = $derived(status ? serviceMeta[status.erp] : fallback);
	let login = $derived<Meta>(
		status
			? status.userEmail
				? { label: status.userEmail, dot: 'bg-emerald-400' }
				: { label: 'Nicht angemeldet', dot: 'bg-slate-500' }
			: fallback
	);
	let connectionDetail = $derived(
		status?.supabase.connection === 'connected'
			? `${status.supabase.host} · ${status.supabase.latencyMs} ms`
			: (status?.supabase.detail ?? null)
	);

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

<!-- One line per row so the layout never shifts; extra info only as hover tooltip. -->
{#snippet row(label: string, meta: Meta, detail: string | null = null)}
	<div class="flex items-center justify-between gap-3 py-2.5">
		<span class="text-slate-400">{label}</span>
		<span class="inline-flex min-w-0 items-center gap-2 font-medium" title={detail ?? undefined}>
			<span class={['size-2 shrink-0 rounded-full', meta.dot]} aria-hidden="true"></span>
			<span class="truncate">{meta.label}</span>
		</span>
	</div>
{/snippet}

<div class="text-sm">
	<div class="flex items-center justify-between">
		<h3 class="text-xs font-semibold tracking-wide text-slate-400 uppercase">Supabase</h3>
		<button
			type="button"
			onclick={refresh}
			disabled={loading}
			class="text-xs font-medium text-blue-400 hover:text-blue-300 disabled:opacity-50"
		>
			{loading ? 'Prüfe …' : 'Erneut prüfen'}
		</button>
	</div>

	<div class="mt-1 divide-y divide-slate-800">
		{@render row('Verbindung', connection, connectionDetail)}
		{@render row('Datenbank', database, status?.databaseDetail ?? null)}
		{@render row('Login', login)}
	</div>

	<h3 class="mt-5 text-xs font-semibold tracking-wide text-slate-400 uppercase">
		KI-Extraktion (simuliert)
	</h3>
	<div class="mt-1 divide-y divide-slate-800">
		{@render row('Endpunkt', extraction)}
	</div>

	<h3 class="mt-5 text-xs font-semibold tracking-wide text-slate-400 uppercase">ERP (simuliert)</h3>
	<div class="mt-1 divide-y divide-slate-800">
		{@render row('Endpunkt', erp)}
	</div>
</div>
