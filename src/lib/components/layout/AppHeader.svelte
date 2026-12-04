<script lang="ts">
	// TODO(supabase): pass the signed-in user's email from the session.
	let { userEmail = null }: { userEmail?: string | null } = $props();
</script>

<header class="border-b border-slate-800 bg-slate-900">
	<div class="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
		<a href="/" class="flex items-center gap-2.5">
			<span
				class="grid size-8 place-items-center rounded-lg bg-blue-600 text-sm font-bold text-white"
				aria-hidden="true">BE</span
			>
			<span class="font-semibold text-slate-100">Bestelleingang</span>
		</a>

		<div class="flex items-center gap-3 text-sm">
			{#if userEmail}
				<span class="hidden text-slate-400 md:inline">{userEmail}</span>
				<a href="/login" class="rounded-lg px-3 py-1.5 font-medium text-slate-400 hover:bg-slate-800">
					Abmelden
				</a>
			{:else}
				<a href="/login" class="rounded-lg px-3 py-1.5 font-medium text-slate-400 hover:bg-slate-800">
					Anmelden
				</a>
			{/if}
		</div>
	</div>
</header>
