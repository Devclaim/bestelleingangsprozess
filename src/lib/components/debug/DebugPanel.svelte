<!--
	Floating debug window (bottom left). Holds all mock/debug tools so they stay
	out of the real app UI. Rendered only in development. Add new tools as tabs.
-->
<script lang="ts">
	import IntakeSimulator from '#lib/components/debug/IntakeSimulator.svelte';
	import StatusTab from '#lib/components/debug/StatusTab.svelte';
	import FloatingDialog from '#lib/components/ui/FloatingDialog.svelte';
	import Tabs from '#lib/components/ui/Tabs.svelte';

	const tabs = [
		{ id: 'status', label: 'Status' },
		{ id: 'intake', label: 'E-Mail-Eingang' }
	];

	let open = $state(false);
	let activeTab = $state('status');
	let toggleButton = $state<HTMLButtonElement | null>(null);
</script>

<button
	bind:this={toggleButton}
	type="button"
	onclick={() => (open = !open)}
	aria-expanded={open}
	class={[
		'fixed bottom-4 left-4 z-50 inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold shadow-lg',
		'border border-slate-700 transition-colors',
		open ? 'bg-amber-400 text-slate-900' : 'bg-slate-800 text-white hover:bg-slate-700'
	]}
>
	<span
		class={['size-2 rounded-full', open ? 'bg-slate-900' : 'bg-amber-400']}
		aria-hidden="true"
	></span>
	Debug
</button>

<FloatingDialog {open} title="Debug" anchor={toggleButton} onclose={() => (open = false)}>
	<Tabs {tabs} bind:active={activeTab} />
	<!-- Fixed height so the window does not jump when switching tabs or sending. -->
	<div class="mt-4 h-[24rem]">
		{#if activeTab === 'status'}
			<StatusTab />
		{:else if activeTab === 'intake'}
			<IntakeSimulator />
		{/if}
	</div>
</FloatingDialog>
