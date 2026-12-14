<script lang="ts">
	import type { Snippet } from 'svelte';

	let { title, subtitle, actions }: { title: string; subtitle?: string; actions?: Snippet } =
		$props();
</script>

<div class="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
	<div>
		<h1 class="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
		{#if subtitle}<p class="mt-1.5 max-w-2xl text-stone-600">{subtitle}</p>{/if}
	</div>
	{#if actions}<div class="flex shrink-0 gap-2">{@render actions()}</div>{/if}
</div>
