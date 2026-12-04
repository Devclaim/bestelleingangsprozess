<!-- Signed-in area. Access is checked in +layout.server.ts. -->
<script lang="ts">
	import AppHeader from '#lib/components/layout/AppHeader.svelte';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
</script>

<div class="min-h-screen bg-slate-950 text-slate-100">
	<AppHeader userEmail={data.user.email} />
	<main class="mx-auto max-w-7xl px-4 py-8 pb-24 sm:px-6">
		{@render children()}
	</main>
</div>
