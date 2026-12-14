<script lang="ts">
	import PageHeader from '$lib/components/PageHeader.svelte';
	import RankBadge from '$lib/components/RankBadge.svelte';
	import TeamStandings from '$lib/components/TeamStandings.svelte';
	import { formatSteps } from '$lib/shared/steps';

	let { data } = $props();
	let view = $state<'teams' | 'deelnemers'>('teams');
</script>

<svelte:head><title>Klassement · Stap</title></svelte:head>

<PageHeader
	title="Klassement"
	subtitle="Teams staan gerangschikt op het totaal aantal stappen van alle leden."
/>

<div
	class="mb-4 inline-flex rounded-xl bg-stone-200/70 p-1 lg:hidden"
	role="tablist"
	aria-label="Klassement"
>
	{#each [['teams', 'Teams'], ['deelnemers', 'Deelnemers']] as [value, label] (value)}
		<button
			role="tab"
			aria-selected={view === value}
			class="min-h-10 rounded-lg px-4 text-sm font-semibold {view === value
				? 'bg-white text-stone-900 shadow-sm'
				: 'text-stone-600'}"
			onclick={() => (view = value as typeof view)}
		>
			{label}
		</button>
	{/each}
</div>

<div class="grid gap-6 lg:grid-cols-2">
	<section class="card {view === 'teams' ? '' : 'hidden lg:block'}" aria-labelledby="teams-title">
		<h2 id="teams-title" class="mb-2 text-lg font-semibold">Teams</h2>
		{#if data.teams.length === 0}
			<p class="py-4 text-stone-600">Er zijn nog geen teams.</p>
		{:else}
			<TeamStandings teams={data.teams} highlightTeamId={data.user?.teamId ?? null} />
		{/if}
	</section>

	<section
		class="card {view === 'deelnemers' ? '' : 'hidden lg:block'}"
		aria-labelledby="participants-title"
	>
		<h2 id="participants-title" class="mb-2 text-lg font-semibold">Deelnemers</h2>
		{#if data.participants.length === 0}
			<p class="py-4 text-stone-600">Er zijn nog geen deelnemers.</p>
		{:else}
			<ol class="divide-y divide-stone-100">
				{#each data.participants as participant, index (participant.id)}
					<li
						class="-mx-5 flex items-center gap-3 px-5 py-3 sm:-mx-6 sm:px-6 {participant.id ===
						data.user?.id
							? 'bg-brand-50/60'
							: ''}"
					>
						<RankBadge rank={index + 1} />
						<div class="min-w-0 flex-1">
							<p class="truncate font-semibold text-stone-900">
								{participant.name}
								{#if participant.id === data.user?.id}<span
										class="ml-1 text-xs font-medium text-brand-700"
									>
										(jij)
									</span>{/if}
							</p>
							<a
								href="/teams/{participant.teamId}"
								class="text-sm text-stone-500 hover:text-brand-700 hover:underline"
							>
								{participant.teamName}
							</a>
						</div>
						<span class="numeric font-semibold">{formatSteps(participant.totalSteps)}</span>
					</li>
				{/each}
			</ol>
		{/if}
	</section>
</div>
