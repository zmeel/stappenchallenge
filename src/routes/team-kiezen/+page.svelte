<script lang="ts">
	import { enhance } from '$app/forms';
	import Alert from '#lib/components/Alert.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import { trackSubmitting } from '#lib/components/forms.ts';

	let { data, form } = $props();
	let selectedTeamId = $state<number | null>(null);
	let submitting = $state(false);
	let selectedTeam = $derived(data.teams.find((team) => team.id === selectedTeamId));
</script>

<svelte:head><title>Kies je team · Stap</title></svelte:head>

<PageHeader
	title="Kies je team"
	subtitle="Sluit je aan bij een team voor {data.challengeName}. Teams kunnen maximaal {data.maxTeamSize} deelnemers hebben."
/>

{#if data.teams.length === 0}
	<div class="card text-center text-stone-600">
		Er zijn nog geen teams. De beheerder maakt ze binnenkort aan. Kom later nog eens terug.
	</div>
{:else}
	<form method="POST" use:enhance={trackSubmitting((busy) => (submitting = busy), false)}>
		<fieldset>
			<legend class="sr-only">Teams</legend>
			<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{#each data.teams as team (team.id)}
					{@const isFull = team.memberCount >= data.maxTeamSize}
					<label
						class="card relative flex cursor-pointer flex-col gap-3 transition has-checked:border-brand-600 has-checked:ring-3 has-checked:ring-brand-100 has-disabled:cursor-not-allowed has-disabled:opacity-60 has-focus-visible:outline-3 has-focus-visible:outline-brand-500"
					>
						<input
							type="radio"
							name="teamId"
							value={team.id}
							bind:group={selectedTeamId}
							disabled={isFull}
							class="sr-only"
						/>
						<div class="flex items-start justify-between gap-2">
							<span class="text-lg font-semibold">{team.name}</span>
							<span
								class="rounded-full px-2.5 py-1 text-xs font-semibold {isFull
									? 'bg-stone-200 text-stone-700'
									: 'bg-brand-50 text-brand-800'}"
							>
								{isFull
									? 'Vol'
									: `${data.maxTeamSize - team.memberCount} plek${data.maxTeamSize - team.memberCount === 1 ? '' : 'ken'} vrij`}
							</span>
						</div>
						<div class="h-2 overflow-hidden rounded-full bg-stone-100" aria-hidden="true">
							<div
								class="h-full rounded-full bg-brand-500"
								style="width: {Math.min(100, (team.memberCount / data.maxTeamSize) * 100)}%"
							></div>
						</div>
						<p class="text-sm text-stone-600">
							{team.members.length === 0
								? 'Nog geen leden: wees de eerste!'
								: team.members.map((member) => member.name).join(', ')}
						</p>
					</label>
				{/each}
			</div>
		</fieldset>

		<div class="sticky bottom-20 mt-6 md:bottom-4">
			<div class="card flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
				<p class="text-sm text-stone-600">
					{#if selectedTeam}
						Je sluit je aan bij <strong class="text-stone-900">{selectedTeam.name}</strong>.
						Wisselen kan daarna alleen via de beheerder.
					{:else}
						Selecteer hierboven een team.
					{/if}
				</p>
				<button class="btn-primary w-full sm:w-auto" disabled={!selectedTeam || submitting}>
					{submitting ? 'Bezig…' : 'Aansluiten'}
				</button>
			</div>
			{#if form?.error}
				<div class="mt-3"><Alert tone="error">{form.error}</Alert></div>
			{/if}
		</div>
	</form>
{/if}
