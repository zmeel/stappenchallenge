<script lang="ts">
	import { enhance } from '$app/forms';
	import Alert from '#lib/components/Alert.svelte';
	import Icon from '#lib/components/Icon.svelte';

	let { data, form } = $props();
</script>

<svelte:head><title>Teams · Beheer · Stap</title></svelte:head>

<section class="card mb-6" aria-labelledby="new-team-title">
	<h2 id="new-team-title" class="text-lg font-semibold">
		Teams toevoegen aan {data.challengeName}
	</h2>
	<p class="mt-1 text-sm text-stone-600">
		Nieuwe teams krijgen automatisch een naam (Team 1, Team 2, …). Teamleden kunnen die naam later
		zelf aanpassen.
	</p>
	<form method="POST" action="?/create" class="mt-4 flex flex-wrap items-end gap-3" use:enhance>
		<div>
			<label for="team-count" class="label">Aantal</label>
			<input
				id="team-count"
				name="count"
				type="number"
				min="1"
				max="20"
				value="1"
				class="input w-24"
			/>
		</div>
		<button class="btn-primary"><Icon name="plus" size={16} /> Toevoegen</button>
	</form>
	<div class="mt-4 space-y-2">
		{#if form?.created}
			<Alert tone="success">Toegevoegd: {form.created.join(', ')}</Alert>
		{/if}
		{#if form?.error}
			<Alert tone="error">{form.error}</Alert>
		{/if}
	</div>
</section>

<section class="card overflow-hidden p-0 sm:p-0" aria-labelledby="teams-title">
	<h2 id="teams-title" class="border-b border-stone-200 px-5 py-4 text-lg font-semibold">
		Teams <span class="font-normal text-stone-500">({data.teams.length})</span>
	</h2>
	{#if data.teams.length === 0}
		<p class="px-5 py-6 text-stone-600">Nog geen teams. Voeg er hierboven een paar toe.</p>
	{:else}
		<ul class="divide-y divide-stone-100">
			{#each data.teams as team (team.id)}
				<li class="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
					<div class="min-w-0">
						<a
							href="/teams/{team.id}"
							class="font-semibold text-stone-900 hover:text-brand-700 hover:underline"
						>
							{team.name}
						</a>
						<p class="text-sm text-stone-600">
							<span class="numeric font-medium">{team.memberCount}/{data.maxTeamSize}</span> ·
							{team.members.length === 0
								? 'geen leden'
								: team.members.map((member) => member.name).join(', ')}
						</p>
					</div>
					<form method="POST" action="?/delete" use:enhance>
						<input type="hidden" name="teamId" value={team.id} />
						<button
							class="btn-danger"
							disabled={team.memberCount > 0}
							title={team.memberCount > 0
								? 'Alleen lege teams kunnen worden verwijderd'
								: undefined}
						>
							Verwijderen
						</button>
					</form>
				</li>
			{/each}
		</ul>
	{/if}
</section>
