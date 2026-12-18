<script lang="ts">
	import { page } from '$app/state';
	import Alert from '#lib/components/Alert.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import StepGrid from '#lib/components/step-grid/StepGrid.svelte';

	let { data } = $props();
	let isWelcome = $derived(page.url.searchParams.has('welkom'));
</script>

<svelte:head><title>Mijn stappen · Stap</title></svelte:head>

<PageHeader
	title="Mijn stappen"
	subtitle="{data.challengeName}: vul je stappen per dag in. Wijzigingen worden automatisch opgeslagen."
/>

<div class="mb-6 space-y-3">
	{#if isWelcome}
		<Alert tone="success">
			Welkom bij <strong>{data.teamName}</strong>! Vul hieronder je eerste stappen in.
		</Alert>
	{/if}
	{#if data.entryLocked}
		<Alert tone="info">
			De invoer is gesloten. Je kunt je stappen nog bekijken, maar niet meer wijzigen.
		</Alert>
	{/if}
</div>

<StepGrid weeks={data.weeks} steps={data.steps} />

<details class="mt-8 rounded-2xl border border-stone-200 bg-white p-5 text-sm text-stone-700">
	<summary class="cursor-pointer font-semibold text-stone-900">Tips voor snel invullen</summary>
	<ul class="mt-3 list-disc space-y-1.5 pl-5">
		<li>
			<kbd>Tab</kbd> gaat naar de volgende dag, <kbd>Shift</kbd> + <kbd>Tab</kbd> naar de vorige.
		</li>
		<li>
			<kbd>Enter</kbd> gaat naar dezelfde dag in de volgende week (op mobiel: de volgende dag). Pijltjestoetsen
			werken ook.
		</li>
		<li><kbd>Esc</kbd> zet een cel terug naar de opgeslagen waarde.</li>
		<li>
			Kopieer een rij of kolom uit Excel of je stappen-app en plak die in een cel: de volgende dagen
			worden automatisch gevuld.
		</li>
		<li>Maak een cel leeg om de invoer van die dag te verwijderen.</li>
	</ul>
</details>

<style>
	kbd {
		border: 1px solid var(--color-stone-300);
		border-bottom-width: 2px;
		border-radius: 0.375rem;
		padding: 0 0.35rem;
		font-size: 0.8em;
		font-family: inherit;
		background: var(--color-stone-50);
	}
</style>
