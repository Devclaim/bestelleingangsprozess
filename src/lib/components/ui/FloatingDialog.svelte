<!--
	Non-modal floating dialog anchored to a screen corner.
	The page behind it stays usable; Escape or a click outside closes it.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';

	type Props = {
		open: boolean;
		title: string;
		subtitle?: string;
		position?: 'bottom-left' | 'bottom-right';
		/** Element that toggles the dialog; clicks on it do not count as "outside". */
		anchor?: HTMLElement | null;
		onclose: () => void;
		children: Snippet;
	};

	let {
		open,
		title,
		subtitle,
		position = 'bottom-left',
		anchor = null,
		onclose,
		children
	}: Props = $props();

	let dialog = $state<HTMLElement | null>(null);

	const positions = {
		'bottom-left': 'left-4 bottom-20',
		'bottom-right': 'right-4 bottom-20'
	};

	function handleKeydown(event: KeyboardEvent) {
		if (open && event.key === 'Escape') onclose();
	}

	function handlePointerdown(event: PointerEvent) {
		if (!open || !(event.target instanceof Node)) return;
		if (dialog?.contains(event.target) || anchor?.contains(event.target)) return;
		onclose();
	}
</script>

<svelte:window onkeydown={handleKeydown} onpointerdown={handlePointerdown} />

{#if open}
	<div
		bind:this={dialog}
		role="dialog"
		aria-label={title}
		class={[
			'fixed z-50 flex max-h-[calc(100vh-7rem)] w-[min(28rem,calc(100vw-2rem))] flex-col',
			'overflow-hidden rounded-2xl border border-amber-500/40 bg-slate-900 text-slate-100 shadow-2xl shadow-black/50',
			positions[position]
		]}
	>
		<header class="flex items-start justify-between gap-3 border-b border-slate-800 px-4 py-3">
			<div>
				<h2 class="text-sm font-semibold">{title}</h2>
				{#if subtitle}<p class="text-xs text-slate-400">{subtitle}</p>{/if}
			</div>
			<button
				type="button"
				onclick={onclose}
				class="rounded-md px-2 py-1 text-slate-400 hover:bg-slate-800 hover:text-white"
				aria-label="Schließen"
			>
				✕
			</button>
		</header>
		<div class="overflow-y-auto p-4">
			{@render children()}
		</div>
	</div>
{/if}
