<!--
	Tab bar. The parent renders the active panel:
	<Tabs {tabs} bind:active /> {#if active === 'x'} … {/if}
-->
<script lang="ts">
	type Tab = { id: string; label: string };

	let { tabs, active = $bindable() }: { tabs: Tab[]; active: string } = $props();
</script>

<div role="tablist" class="flex gap-1 rounded-lg bg-slate-950/60 p-1">
	{#each tabs as tab (tab.id)}
		<button
			type="button"
			role="tab"
			aria-selected={active === tab.id}
			onclick={() => (active = tab.id)}
			class={[
				'flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
				active === tab.id ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
			]}
		>
			{tab.label}
		</button>
	{/each}
</div>
