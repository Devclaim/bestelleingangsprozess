<script lang="ts">
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import StatusBadge from '#lib/components/ui/StatusBadge.svelte';
	import { formatBytes, formatDate, formatDateTime } from '#lib/format.js';
	import { errorStatuses, intakeStatusMeta, processingStatuses } from '#lib/intake-status.js';
	import { refreshWhile } from '#lib/refresh-while.svelte.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let intake = $derived(data.intake);

	refreshWhile(() => processingStatuses.includes(intake.status));
	let canTransfer = $derived(intake.status === 'transfer_failed');
	let isError = $derived(errorStatuses.includes(intake.status) || intake.status === 'clarification');
</script>

<svelte:head>
	<title>{intake.subject} · Bestelleingang</title>
</svelte:head>

<a href="/" class="text-sm font-medium text-blue-400 hover:underline">← Alle Eingänge</a>

<div class="mt-4 flex flex-wrap items-start justify-between gap-4">
	<div>
		<div class="flex flex-wrap items-center gap-3">
			<h1 class="text-2xl font-bold tracking-tight">{intake.subject}</h1>
			<StatusBadge status={intake.status} />
		</div>
		<p class="mt-1 text-slate-400">
			von {intake.sender} · {formatDateTime(intake.receivedAt)}
		</p>
	</div>

	<!-- Mockup: actions are not wired yet. -->
	<div class="flex flex-wrap gap-2">
		{#if intake.status === 'clarification'}
			<Button variant="secondary">Als geklärt markieren</Button>
		{/if}
		{#if intake.status === 'extraction_failed'}
			<Button variant="secondary">Extraktion erneut starten</Button>
		{/if}
		{#if canTransfer}
			<Button>{intake.status === 'transfer_failed' ? 'Erneut an ERP übertragen' : 'An ERP übertragen'}</Button>
		{/if}
	</div>
</div>

{#if isError && intake.errorReason}
	<div
		class={[
			'mt-5 rounded-xl border px-4 py-3 text-sm',
			intake.status === 'clarification'
				? 'border-amber-500/30 bg-amber-500/10 text-amber-200'
				: 'border-red-500/30 bg-red-500/10 text-red-200'
		]}
	>
		<span class="font-semibold">{intakeStatusMeta[intake.status].label}:</span>
		{intake.errorReason}
	</div>
{/if}

<div class="mt-6 grid gap-6 lg:grid-cols-3">
	<div class="space-y-6 lg:col-span-2">
		<Card
			title="Extrahierte Bestellungen"
			description="{intake.orders.length} Bestellung(en) aus dieser E-Mail"
		>
			{#if intake.orders.length === 0}
				<p class="text-sm text-slate-400">
					{intake.status === 'new' || intake.status === 'extracting'
						? 'Die Extraktion läuft noch.'
						: 'Es konnten keine Bestellungen extrahiert werden.'}
				</p>
			{:else}
				<div class="space-y-5">
					{#each intake.orders as order (order.id)}
						<article class="rounded-xl border border-slate-800">
							<header class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-3">
								<div class="flex items-center gap-2">
									<h3 class="font-semibold">Bestellung {order.orderNumber ?? '–'}</h3>
									<Badge>
										{order.source === 'email_body' ? 'E-Mail-Text' : order.attachmentFileName}
									</Badge>
								</div>
								{#if order.erpId}
									<Badge tone="success">ERP {order.erpId}</Badge>
								{/if}
							</header>

							<dl class="grid gap-x-6 gap-y-3 px-4 py-3 text-sm sm:grid-cols-3">
								<div>
									<dt class="text-slate-400">Kunde</dt>
									<dd class={order.customerName ? 'font-medium' : 'font-medium text-red-400'}>
										{order.customerName ?? 'fehlt'}
									</dd>
								</div>
								<div>
									<dt class="text-slate-400">Bestelldatum</dt>
									<dd class="font-medium">{order.orderDate ? formatDate(order.orderDate) : '–'}</dd>
								</div>
								<div>
									<dt class="text-slate-400">Lieferadresse</dt>
									<dd class="font-medium">{order.deliveryAddress ?? '–'}</dd>
								</div>
							</dl>

							<table class="w-full border-t border-slate-800 text-sm">
								<thead class="text-left text-xs text-slate-400 uppercase">
									<tr>
										<th class="px-4 py-2">Artikel</th>
										<th class="px-4 py-2">Bezeichnung</th>
										<th class="px-4 py-2 text-right">Menge</th>
									</tr>
								</thead>
								<tbody class="divide-y divide-slate-800">
									{#each order.items as item, index (index)}
										<tr>
											<td class="px-4 py-2 font-mono text-xs">{item.itemNumber ?? '–'}</td>
											<td class="px-4 py-2">{item.description ?? '–'}</td>
											<td
												class={[
													'px-4 py-2 text-right tabular-nums',
													item.quantity === null && 'font-medium text-red-400'
												]}
											>
												{item.quantity ?? 'fehlt'}
											</td>
										</tr>
									{/each}
								</tbody>
							</table>
						</article>
					{/each}
				</div>
			{/if}
		</Card>

		<Card title="Original-E-Mail">
			<dl class="grid gap-3 text-sm sm:grid-cols-2">
				<div><dt class="text-slate-400">Von</dt><dd>{intake.sender}</dd></div>
				<div><dt class="text-slate-400">An</dt><dd>{intake.recipient}</dd></div>
				<div class="sm:col-span-2">
					<dt class="text-slate-400">Message-ID</dt>
					<dd class="font-mono text-xs break-all">{intake.messageId}</dd>
				</div>
			</dl>
			<p class="mt-4 rounded-lg bg-slate-950 p-4 text-sm whitespace-pre-line text-slate-300">
				{intake.body || '(kein Text)'}
			</p>
		</Card>
	</div>

	<div class="space-y-6">
		<Card title="Anhänge">
			{#if intake.attachments.length === 0}
				<p class="text-sm text-slate-400">Keine Anhänge.</p>
			{:else}
				<ul class="space-y-2 text-sm">
					{#each intake.attachments as attachment (attachment.fileName)}
						<li class="flex items-center justify-between gap-3 rounded-lg border border-slate-800 px-3 py-2">
							<span class="truncate font-medium">{attachment.fileName}</span>
							<span class="shrink-0 text-slate-400">{formatBytes(attachment.size)}</span>
						</li>
					{/each}
				</ul>
			{/if}
		</Card>

		<Card title="Verlauf">
			<ol class="space-y-4 border-l border-slate-800 pl-4 text-sm">
				{#each [...intake.history].reverse() as change (change.createdAt + change.statusAfter)}
					<li class="relative">
						<span
							class="absolute top-1.5 -left-[1.3rem] size-2 rounded-full bg-slate-600"
							aria-hidden="true"
						></span>
						<StatusBadge status={change.statusAfter} />
						<p class="mt-1 text-slate-400">
							{formatDateTime(change.createdAt)} · {change.changedBy ?? 'automatisch'}
						</p>
						{#if change.reason}<p class="mt-0.5 text-slate-300">{change.reason}</p>{/if}
					</li>
				{/each}
			</ol>
		</Card>
	</div>
</div>
