<script lang="ts">
	import { enhance } from '$app/forms';
	import Alert from '#lib/components/Alert.svelte';
	import FormField from '#lib/components/FormField.svelte';
	import { trackSubmitting } from '#lib/components/forms.ts';
	import type { Challenge } from '#lib/server/db/schema.ts';

	type Props = { challenge: Challenge; saved: boolean; errors: Record<string, string> };
	let { challenge, saved, errors }: Props = $props();
	let submitting = $state(false);
</script>

<section class="card" aria-labelledby="challenge-title">
	<p class="eyebrow">Actieve challenge</p>
	<h2 id="challenge-title" class="mt-1 text-lg font-semibold">{challenge.name}</h2>
	<form
		method="POST"
		action="?/saveChallenge"
		class="mt-5 grid gap-5"
		use:enhance={trackSubmitting((busy) => (submitting = busy), false)}
	>
		{#if saved}<Alert tone="success">Challenge opgeslagen.</Alert>{/if}
		{#if errors.form}<Alert tone="error">{errors.form}</Alert>{/if}
		<FormField
			label="Naam"
			name="name"
			required
			maxlength={60}
			value={challenge.name}
			error={errors.name}
		/>
		<div class="grid gap-5 sm:grid-cols-2">
			<FormField
				label="Startdatum"
				name="startDate"
				type="date"
				required
				value={challenge.startDate}
				error={errors.startDate}
			/>
			<FormField
				label="Einddatum"
				name="endDate"
				type="date"
				required
				value={challenge.endDate}
				error={errors.endDate}
			/>
		</div>
		<FormField
			label="Max. deelnemers per team"
			name="maxTeamSize"
			type="number"
			min={1}
			max={100}
			required
			value={challenge.maxTeamSize}
			error={errors.maxTeamSize}
			hint="Verlaag je dit, dan blijven bestaande leden in hun team."
		/>
		<label class="flex items-start gap-3 rounded-xl border border-stone-200 p-4">
			<input
				type="checkbox"
				name="entryLocked"
				checked={challenge.entryLocked}
				class="mt-0.5 size-5 accent-brand-700"
			/>
			<span>
				<span class="block font-medium text-stone-900">Invoer vergrendelen</span>
				<span class="block text-sm text-stone-600">
					Deelnemers kunnen hun stappen dan niet meer wijzigen. Handig na afloop van de challenge.
				</span>
			</span>
		</label>
		<button class="btn-primary justify-self-start" disabled={submitting}>
			{submitting ? 'Opslaan…' : 'Challenge opslaan'}
		</button>
	</form>
</section>
