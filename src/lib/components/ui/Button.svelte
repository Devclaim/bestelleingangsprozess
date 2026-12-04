<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	type Props = HTMLButtonAttributes & {
		variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
		size?: 'sm' | 'md';
		children: Snippet;
	};

	let {
		variant = 'primary',
		size = 'md',
		type = 'button',
		class: className = '',
		children,
		...rest
	}: Props = $props();

	const variants = {
		primary: 'bg-blue-600 text-white hover:bg-blue-500',
		secondary: 'border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800/60',
		ghost: 'text-slate-400 hover:bg-slate-800 hover:text-slate-100',
		danger: 'bg-red-600 text-white hover:bg-red-700'
	};

	const sizes = {
		sm: 'px-3 py-1.5 text-sm',
		md: 'px-4 py-2.5 text-sm'
	};
</script>

<button
	{type}
	class={[
		'inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors',
		'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600',
		'disabled:cursor-not-allowed disabled:opacity-60',
		variants[variant],
		sizes[size],
		className
	]}
	{...rest}
>
	{@render children()}
</button>
