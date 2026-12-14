<script lang="ts">
	let { rank }: { rank: number } = $props();

	const medalColors: Record<number, string> = {
		1: 'bg-gold text-white',
		2: 'bg-silver text-white',
		3: 'bg-bronze text-white'
	};
</script>

<span
	class="numeric inline-flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold {medalColors[
		rank
	] ?? 'bg-stone-100 text-stone-600'}"
	aria-label="Plaats {rank}"
>
	{rank}
</span>
