<script lang="ts">
	import IntakeTable from '#lib/components/intake/IntakeTable.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import KpiCard from '#lib/components/ui/KpiCard.svelte';
	import StatusBadge from '#lib/components/ui/StatusBadge.svelte';
	import { formatPercent } from '#lib/format.js';
	import { computeMetrics, type MetricsScope } from '#lib/intake-metrics.js';
	import { errorStatuses, intakeStatusMeta, processingStatuses } from '#lib/intake-status.js';
	import { refreshWhile } from '#lib/refresh-while.svelte.js';
	import type { IntakeStatus, OrderIntake } from '#lib/types/intake.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let intakes = $derived(data.intakes);
	let scope = $state<MetricsScope>('all');
	let metrics = $derived(computeMetrics(intakes, scope));

	const scopes: { id: MetricsScope; label: string }[] = [
		{ id: 'all', label: 'Gesamt' },
		{ id: 'today', label: 'Heute' }
	];

	refreshWhile(() => intakes.some((i) => processingStatuses.includes(i.status)));

	const filters: { id: string; label: string; matches: (intake: OrderIntake) => boolean }[] = [
		{ id: 'all', label: 'Alle', matches: () => true },
		{ id: 'processing', label: 'In Verarbeitung', matches: (i) => processingStatuses.includes(i.status) },
		{ id: 'clarification', label: 'In Klärung', matches: (i) => i.status === 'clarification' },
		{ id: 'errors', label: 'Fehler', matches: (i) => errorStatuses.includes(i.status) },
		{ id: 'transferred', label: 'Übermittelt', matches: (i) => i.status === 'transferred' }
	];

	let activeFilterId = $state('all');
	let activeFilter = $derived(filters.find((f) => f.id === activeFilterId) ?? filters[0]);
	let visibleIntakes = $derived(intakes.filter(activeFilter.matches));

	const legend = Object.entries(intakeStatusMeta) as [IntakeStatus, { description: string }][];
</script>

<svelte:head>
	<title>Eingänge · Bestelleingang</title>
</svelte:head>

<div class="flex flex-wrap items-end justify-between gap-4">
	<div>
		<h1 class="text-2xl font-bold tracking-tight">Bestelleingänge</h1>
		<p class="mt-1 text-slate-400">
			Automatisch erfasste Bestell-E-Mails und ihr aktueller Verarbeitungsstand.
		</p>
	</div>

	<div class="flex gap-1.5" role="group" aria-label="Zeitraum der Kennzahlen">
		{#each scopes as option (option.id)}
			<button
				type="button"
				onclick={() => (scope = option.id)}
				aria-pressed={scope === option.id}
				class={[
					'rounded-full px-3 py-1 text-sm font-medium transition-colors',
					scope === option.id
						? 'bg-slate-100 text-slate-900'
						: 'bg-slate-800 text-slate-400 hover:bg-slate-700'
				]}
			>
				{option.label}
			</button>
		{/each}
	</div>
</div>

<div class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
	<KpiCard label="Bestellungen" value={metrics.orders} hint="aus {metrics.intakes} E-Mails" />
	<KpiCard
		label="Fehlerquote"
		value={formatPercent(metrics.errorRate)}
		hint="{metrics.failed} von {metrics.finished} verarbeiteten Eingängen"
		tone={metrics.errorRate > 0.1 ? 'danger' : 'default'}
	/>
	<KpiCard
		label="In Klärung"
		value={metrics.clarification}
		tone={metrics.clarification > 0 ? 'warning' : 'default'}
	/>
	<KpiCard label="An ERP übermittelt" value={metrics.transferred} hint="Eingänge" />
</div>

<Card class="mt-6" title="Eingänge" description="{visibleIntakes.length} von {intakes.length} Eingängen">
	{#snippet actions()}
		<div class="flex flex-wrap gap-1.5" role="group" aria-label="Nach Status filtern">
			{#each filters as filter (filter.id)}
				<button
					type="button"
					onclick={() => (activeFilterId = filter.id)}
					aria-pressed={activeFilterId === filter.id}
					class={[
						'rounded-full px-3 py-1 text-sm font-medium transition-colors',
						activeFilterId === filter.id
							? 'bg-slate-100 text-slate-900'
							: 'bg-slate-800 text-slate-400 hover:bg-slate-700'
					]}
				>
					{filter.label}
				</button>
			{/each}
		</div>
	{/snippet}

	<div class="-m-5">
		<IntakeTable intakes={visibleIntakes} />
	</div>
</Card>

<Card class="mt-6" title="Status">
	<dl class="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
		{#each legend as [status, meta] (status)}
			<div class="flex items-start gap-3">
				<dt class="w-36 shrink-0"><StatusBadge {status} /></dt>
				<dd class="text-slate-400">{meta.description}</dd>
			</div>
		{/each}
	</dl>
</Card>
