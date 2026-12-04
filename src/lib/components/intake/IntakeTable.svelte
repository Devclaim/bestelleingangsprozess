<script lang="ts">
	import StatusBadge from '#lib/components/ui/StatusBadge.svelte';
	import { formatReceived } from '#lib/format.js';
	import type { OrderIntake } from '#lib/types/intake.js';

	let { intakes }: { intakes: OrderIntake[] } = $props();
</script>

<div class="overflow-x-auto">
	<table class="w-full min-w-[44rem] text-left text-sm">
		<thead class="border-b border-slate-800 text-xs font-semibold tracking-wide text-slate-400 uppercase">
			<tr>
				<th class="py-3 pr-4 pl-5">Eingang</th>
				<th class="px-4 py-3">Eingegangen</th>
				<th class="px-4 py-3">Kunde</th>
				<th class="px-4 py-3 text-right">Bestellungen</th>
				<th class="px-4 py-3 text-right">Anhänge</th>
				<th class="py-3 pr-5 pl-4">Status</th>
			</tr>
		</thead>
		<tbody class="divide-y divide-slate-800">
			{#each intakes as intake (intake.id)}
				{@const customer = intake.orders.find((order) => order.customerName)?.customerName}
				<tr class="group relative hover:bg-slate-800/60">
					<td class="py-3 pr-4 pl-5">
						<a href="/intakes/{intake.id}" class="font-medium text-slate-100 after:absolute after:inset-0">
							{intake.subject}
						</a>
						<p class="text-slate-400">{intake.sender}</p>
						{#if intake.errorReason}
							<p class="mt-0.5 text-xs text-red-400">{intake.errorReason}</p>
						{/if}
					</td>
					<td class="px-4 py-3 whitespace-nowrap text-slate-400">{formatReceived(intake.receivedAt)}</td>
					<td class="px-4 py-3 text-slate-300">{customer ?? '–'}</td>
					<td class="px-4 py-3 text-right tabular-nums">{intake.orders.length}</td>
					<td class="px-4 py-3 text-right tabular-nums">{intake.attachments.length}</td>
					<td class="py-3 pr-5 pl-4"><StatusBadge status={intake.status} /></td>
				</tr>
			{:else}
				<tr>
					<td colspan="6" class="px-5 py-10 text-center text-slate-400">
						Keine Eingänge für diesen Filter.
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
</div>
