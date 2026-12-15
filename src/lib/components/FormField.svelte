<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';

	type Props = HTMLInputAttributes & {
		label: string;
		name: string;
		/** Needed when two forms on one page have a field with the same name. */
		id?: string;
		error?: string;
		hint?: string;
	};
	let { label, name, id: customId, error, hint, ...inputProps }: Props = $props();

	let id = $derived(customId ?? `field-${name}`);
	let describedBy = $derived(describedById());

	function describedById(): string | undefined {
		if (error) return `${id}-error`;
		if (hint) return `${id}-hint`;
		return undefined;
	}
</script>

<div>
	<label for={id} class="label">{label}</label>
	<input
		{id}
		{name}
		class="input {error ? 'border-red-500' : ''}"
		aria-invalid={error ? 'true' : undefined}
		aria-describedby={describedBy}
		{...inputProps}
	/>
	{#if error}
		<p id="{id}-error" class="mt-1.5 text-sm text-red-700">{error}</p>
	{:else if hint}
		<p id="{id}-hint" class="mt-1.5 text-sm text-stone-500">{hint}</p>
	{/if}
</div>
