<!-- Mockup: later calls supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false } }). -->
<script lang="ts">
	import Button from '#lib/components/ui/Button.svelte';

	let email = $state('');
	let sent = $state(false);

	function requestMagicLink(event: SubmitEvent) {
		event.preventDefault();
		sent = true;
	}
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
			{#if sent}
				<h1 class="text-lg font-semibold">Prüfe dein Postfach</h1>
				<p class="mt-2 text-sm text-slate-400">
					Falls <span class="font-medium text-slate-100">{email}</span> freigeschaltet ist, wurde ein
					Anmeldelink verschickt. Der Link ist nur kurze Zeit gültig.
				</p>
				<Button variant="secondary" class="mt-5 w-full" onclick={() => (sent = false)}>
					Andere E-Mail-Adresse verwenden
				</Button>
			{:else}
				<h1 class="text-lg font-semibold">Anmelden</h1>
				<p class="mt-1 text-sm text-slate-400">
					Wir senden dir einen Anmeldelink per E-Mail. Nur eingeladene Mitarbeitende haben Zugang.
				</p>
				<form class="mt-5 space-y-4" onsubmit={requestMagicLink}>
					<div>
						<label for="email" class="block text-sm font-medium">E-Mail-Adresse</label>
						<input
							id="email"
							type="email"
							required
							autocomplete="email"
							bind:value={email}
							placeholder="name@handels-gmbh.de"
							class="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 placeholder:text-slate-500 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
						/>
					</div>
					<Button type="submit" class="w-full">Magic Link senden</Button>
				</form>
			{/if}
		</div>
	</div>
</main>
