<script lang="ts">
	let {
		label,
		value,
		detail,
		class: className = ''
	}: { label: string; value: string; detail?: string; class?: string } = $props();
</script>

<div class="card {className}">
	<p class="eyebrow">{label}</p>
	<p class="numeric mt-2 text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">{value}</p>
	{#if detail}<p class="mt-1 text-sm text-stone-500">{detail}</p>{/if}
</div>
