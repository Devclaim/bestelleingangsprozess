<script lang="ts">
	import './layout.css';
	import { dev } from '$app/env';
	import DebugPanel from '#lib/components/debug/DebugPanel.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

{@render children()}

{#if dev}
	<DebugPanel />
{/if}
