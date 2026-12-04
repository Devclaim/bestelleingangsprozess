<script lang="ts">
	import { enhance } from '$app/forms';
	import Button from '#lib/components/ui/Button.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let submitting = $state(false);

	const inputClass =
		'mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 placeholder:text-slate-500 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none';
</script>

<svelte:head>
	<title>Anmelden · Bestelleingang</title>
</svelte:head>

<main class="grid min-h-screen place-items-center bg-slate-950 px-4 text-slate-100">
	<div class="w-full max-w-sm">
		<div class="mb-6 flex items-center justify-center gap-2.5">
			<span
				class="grid size-9 place-items-center rounded-lg bg-blue-600 font-bold text-white"
				aria-hidden="true">BE</span
			>
			<span class="text-lg font-semibold">Bestelleingang</span>
		</div>

		<div class="rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-sm shadow-black/20">
			<h1 class="text-lg font-semibold">Anmelden</h1>

			{#if form?.error}
				<p class="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
					{form.error}
				</p>
			{/if}

			<form
				method="POST"
				class="mt-5 space-y-4"
				use:enhance={() => {
					submitting = true;
					return async ({ update }) => {
						await update({ reset: false });
						submitting = false;
					};
				}}
			>
				<input type="hidden" name="redirectTo" value={data.redirectTo} />
				<div>
					<label for="email" class="block text-sm font-medium">E-Mail-Adresse</label>
					<input
						id="email"
						name="email"
						type="email"
						required
						autocomplete="email"
						value={form?.email ?? ''}
						placeholder="name@handels-gmbh.de"
						class={inputClass}
					/>
				</div>
				<div>
					<label for="password" class="block text-sm font-medium">Passwort</label>
					<input
						id="password"
						name="password"
						type="password"
						required
						autocomplete="current-password"
						class={inputClass}
					/>
				</div>
				<Button type="submit" class="w-full" disabled={submitting}>
					{submitting ? 'Wird angemeldet …' : 'Anmelden'}
				</Button>
			</form>
		</div>
	</div>
</main>
