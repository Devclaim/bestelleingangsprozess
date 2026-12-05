<script lang="ts">
	import './layout.css';
	import DebugPanel from '#lib/components/debug/DebugPanel.svelte';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();
</script>

{@render children()}

{#if data.debug}
	<DebugPanel />
{/if}
