<script lang="ts">
	import Badge from '#lib/components/ui/Badge.svelte';
	import { intakeStatusMeta } from '#lib/intake-status.js';
	import type { IntakeStatus } from '#lib/types/intake.js';

	let { status }: { status: IntakeStatus } = $props();

	let meta = $derived(intakeStatusMeta[status]);
</script>

<Badge tone={meta.tone}>
	<span class="size-1.5 rounded-full bg-current" aria-hidden="true"></span>
	{meta.label}
</Badge>
