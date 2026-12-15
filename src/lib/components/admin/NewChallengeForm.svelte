<script lang="ts">
	import { enhance } from '$app/forms';
	import Alert from '$lib/components/Alert.svelte';
	import FormField from '$lib/components/FormField.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import type { SubmitFunction } from '@sveltejs/kit';

	type Suggestion = { name: string; startDate: string; endDate: string; maxTeamSize: number };
	type Props = {
		currentName: string;
		suggestion: Suggestion;
		values?: Record<string, string>;
		errors: Record<string, string>;
		started?: string;
	};
	let { currentName, suggestion, values, errors, started }: Props = $props();

	/** Starting a challenge archives the current one, so ask for confirmation first. */
	const confirmStart: SubmitFunction = ({ formData, cancel }) => {
		const message = `"${formData.get('name')}" starten? "${currentName}" wordt dan vergrendeld en naar het archief verplaatst.`;
		if (!confirm(message)) cancel();
		return async ({ update }) => update({ reset: false });
	};
</script>

<section class="card" aria-labelledby="new-challenge-title">
	<h2 id="new-challenge-title" class="text-lg font-semibold">Nieuwe challenge starten</h2>
	<p class="mt-1 text-sm text-stone-600">
		De huidige challenge wordt vergrendeld en komt in het archief. De nieuwe challenge begint zonder
		teams: maak daarna nieuwe teams aan, dan kiest iedereen opnieuw een team.
	</p>
	{#if started}
		<div class="mt-4">
			<Alert tone="success">
				<strong>{started}</strong> is gestart. Maak nu de teams aan via het tabblad Teams.
			</Alert>
		</div>
	{/if}
	<form method="POST" action="?/startChallenge" class="mt-5 grid gap-5" use:enhance={confirmStart}>
		{#if errors.form}<Alert tone="error">{errors.form}</Alert>{/if}
		<FormField
			label="Naam"
			id="new-challenge-name"
			name="name"
			required
			maxlength={60}
			value={values?.name ?? suggestion.name}
			error={errors.name}
		/>
		<div class="grid gap-5 sm:grid-cols-2">
			<FormField
				label="Startdatum"
				id="new-challenge-startDate"
				name="startDate"
				type="date"
				required
				value={values?.startDate ?? suggestion.startDate}
				error={errors.startDate}
			/>
			<FormField
				label="Einddatum"
				id="new-challenge-endDate"
				name="endDate"
				type="date"
				required
				value={values?.endDate ?? suggestion.endDate}
				error={errors.endDate}
			/>
		</div>
		<FormField
			label="Max. deelnemers per team"
			id="new-challenge-maxTeamSize"
			name="maxTeamSize"
			type="number"
			min={1}
			max={100}
			required
			value={values?.maxTeamSize ?? suggestion.maxTeamSize}
			error={errors.maxTeamSize}
		/>
		<button class="btn-secondary justify-self-start">
			<Icon name="plus" size={16} /> Challenge starten
		</button>
	</form>
</section>
