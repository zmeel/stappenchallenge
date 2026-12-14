<script lang="ts">
	import type { Snippet } from 'svelte';

	let { title, subtitle, children }: { title: string; subtitle: string; children: Snippet } =
		$props();
</script>

<div class="w-full max-w-md">
	<div class="mb-8 flex flex-col items-center text-center">
		<img src="/favicon.svg" alt="" width="56" height="56" class="mb-4" />
		<h1 class="text-3xl font-bold tracking-tight">{title}</h1>
		<p class="mt-2 text-stone-600">{subtitle}</p>
	</div>
	<div class="card">
		{@render children()}
	</div>
</div>
