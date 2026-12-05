<!--
	Debug tool: sends an email fixture to the real intake endpoint POST /api/intakes.
	Only the email payload is sent; expected orders stay mock metadata.
-->
<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import Button from '#lib/components/ui/Button.svelte';
	import { emailFixtures, type EmailFixture } from '#lib/mock/email-fixtures.js';

	type Result = { ok: boolean; httpStatus: number | null; body: unknown };

	let fixtureId = $state(emailFixtures[0].id);
	let fixture = $derived(emailFixtures.find((item) => item.id === fixtureId) ?? emailFixtures[0]);
	let freshMessageId = $state(true);
	let sending = $state(false);
	let result = $state<Result | null>(null);

	/** Uses the current time as receipt time; a fresh messageId avoids duplicate rejection. */
	function buildPayload(item: EmailFixture, fresh: boolean): unknown {
		const payload = item.payload;
		if (typeof payload !== 'object' || payload === null) return payload;
		return {
			...payload,
			receivedAt: new Date().toISOString(),
			...(fresh && { messageId: `${item.id}-${crypto.randomUUID()}@mock.test` })
		};
	}

	function post(payload: unknown) {
		return fetch('/api/intakes', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify(payload)
		});
	}

	async function send() {
		sending = true;
		result = null;
		try {
			const res = await post(buildPayload(fixture, freshMessageId));
			result = {
				ok: res.status === fixture.expectedHttpStatus,
				httpStatus: res.status,
				body: await res.json()
			};
			// Reload page data so the dashboard shows the new intake.
			if (res.status === 201) await invalidateAll();
		} catch {
			result = { ok: false, httpStatus: null, body: { error: 'API nicht erreichbar' } };
		} finally {
			sending = false;
		}
	}

	/** Empties the dashboard: deletes all intakes. */
	async function clearAll() {
		sending = true;
		result = null;
		try {
			const res = await fetch('/api/debug/intakes', { method: 'DELETE' });
			result = { ok: res.ok, httpStatus: res.status, body: await res.json() };
			await invalidateAll();
		} catch {
			result = { ok: false, httpStatus: null, body: { error: 'API nicht erreichbar' } };
		} finally {
			sending = false;
		}
	}

	/** Fills the dashboard: sends every fixture that the API accepts, each with a new messageId. */
	async function sendAll() {
		sending = true;
		result = null;
		const accepted = emailFixtures.filter((item) => item.expectedHttpStatus === 201);
		try {
			const responses = await Promise.all(accepted.map((item) => post(buildPayload(item, true))));
			const created = responses.filter((res) => res.status === 201).length;
			result = {
				ok: created === accepted.length,
				httpStatus: null,
				body: { created, total: accepted.length }
			};
			await invalidateAll();
		} catch {
			result = { ok: false, httpStatus: null, body: { error: 'API nicht erreichbar' } };
		} finally {
			sending = false;
		}
	}
</script>

<div class="flex h-full flex-col gap-3 text-sm">
	<select
		aria-label="Testszenario"
		bind:value={fixtureId}
		onchange={() => (result = null)}
		class="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-slate-100"
	>
		{#each emailFixtures as option (option.id)}
			<option value={option.id}>{option.title}</option>
		{/each}
	</select>

	<!-- Scrolls inside the fixed-height debug window. -->
	<div class="min-h-0 flex-1 space-y-3 overflow-y-auto rounded-lg bg-slate-950/60 p-3 text-xs">
		{#if result}
			<div class={['rounded-md border p-2', result.ok ? 'border-emerald-500/50' : 'border-red-500/50']}>
				<p class="font-medium">
					<span class={result.ok ? 'text-emerald-400' : 'text-red-400'}>{result.ok ? '✓' : '✗'}</span>
					{result.httpStatus ? `HTTP ${result.httpStatus}` : 'Alle'}
				</p>
				<pre class="mt-1 overflow-x-auto">{JSON.stringify(result.body, null, 2)}</pre>
			</div>
		{/if}

		<p class="text-slate-300">{fixture.description}</p>

		<details>
			<summary class="text-slate-400 hover:text-slate-200">Details</summary>
			<div class="mt-3 space-y-3">
				<div>
					<p class="font-semibold text-slate-300">Payload</p>
					<pre class="mt-1 overflow-x-auto">{JSON.stringify(fixture.payload, null, 2)}</pre>
				</div>

				<div>
					<p class="font-semibold text-slate-300">Erwartete Extraktion</p>
					<pre class="mt-1 overflow-x-auto">{JSON.stringify(fixture.expectedOrders, null, 2)}</pre>
				</div>
			</div>
		</details>
	</div>

	<div class="flex items-center gap-3">
		<label class="flex shrink-0 items-center gap-2 text-xs text-slate-400">
			<input type="checkbox" bind:checked={freshMessageId} />
			Neue messageId
		</label>
		<Button class="flex-1" onclick={send} disabled={sending}>
			{sending ? 'Sendet …' : 'Senden'}
		</Button>
	</div>

	<div class="flex gap-3">
		<Button class="flex-1" variant="secondary" onclick={sendAll} disabled={sending}>Alle senden</Button>
		<Button class="flex-1" variant="danger" onclick={clearAll} disabled={sending}>Alle löschen</Button>
	</div>
</div>
