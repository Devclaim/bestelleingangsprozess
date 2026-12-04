<script lang="ts">
	import type { Snippet } from 'svelte';

	type Props = {
		title?: string;
		description?: string;
		actions?: Snippet;
		class?: string;
		children: Snippet;
	};

	let { title, description, actions, class: className = '', children }: Props = $props();
</script>

<section class={['rounded-2xl border border-slate-800 bg-slate-900 shadow-sm shadow-black/20', className]}>
	{#if title || actions}
		<header class="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 px-5 py-4">
			<div>
				{#if title}<h2 class="font-semibold text-slate-100">{title}</h2>{/if}
				{#if description}<p class="mt-0.5 text-sm text-slate-400">{description}</p>{/if}
			</div>
			{#if actions}<div class="flex gap-2">{@render actions()}</div>{/if}
		</header>
	{/if}
	<div class="p-5">
		{@render children()}
	</div>
</section>
