<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import StatCard from '$lib/components/StatCard.svelte';
	import TeamStandings from '$lib/components/TeamStandings.svelte';
	import { formatDayMonth } from '$lib/shared/dates';
	import { formatSteps } from '$lib/shared/steps';

	let { data } = $props();
	let user = $derived(data.user!);
	let myTeam = $derived(data.teams.find((team) => team.id === user.teamId));
	let myTeamRank = $derived(data.teams.findIndex((team) => team.id === user.teamId) + 1);
	let challengeStatus = $derived(describeChallenge(data.challenge));

	function describeChallenge({ startDate, endDate, today }: typeof data.challenge): string {
		const period = `${formatDayMonth(startDate)} t/m ${formatDayMonth(endDate)}`;
		if (today < startDate) return `De challenge start op ${formatDayMonth(startDate)} (${period}).`;
		if (today > endDate) return `De challenge is afgelopen (${period}).`;
		return `De challenge loopt van ${period}.`;
	}
</script>

<svelte:head><title>Overzicht · Stap</title></svelte:head>

<section
	class="mb-8 overflow-hidden rounded-3xl bg-brand-800 px-6 py-8 text-white sm:px-10 sm:py-10"
>
	<p class="text-sm font-medium text-brand-200">{challengeStatus}</p>
	<h1 class="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Hoi {user.name.split(' ')[0]}!</h1>
	{#if user.teamId === null}
		<p class="mt-3 max-w-xl text-brand-100">
			Je zit nog niet in een team. Kies er een om mee te doen.
		</p>
		<a href="/team-kiezen" class="btn mt-6 bg-white text-brand-800 hover:bg-brand-50">
			Kies je team <Icon name="arrowRight" size={16} />
		</a>
	{:else}
		<p class="mt-3 max-w-xl text-brand-100">
			{#if data.missingDays > 0}
				Je hebt nog <strong class="text-white">
					{data.missingDays}
					{data.missingDays === 1 ? 'dag' : 'dagen'}
				</strong> zonder stappen.
			{:else}
				Je bent helemaal bij. Top!
			{/if}
		</p>
		<a href="/stappen" class="btn mt-6 bg-white text-brand-800 hover:bg-brand-50">
			Stappen invullen <Icon name="arrowRight" size={16} />
		</a>
	{/if}
</section>

{#if user.teamId !== null}
	<div class="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
		<StatCard
			label="Jouw stappen"
			value={formatSteps(data.myTotal)}
			detail="{data.myRank}e van {data.participantCount} deelnemers"
		/>
		<StatCard
			label="Jouw team"
			value={myTeam ? formatSteps(myTeam.totalSteps) : '–'}
			detail={myTeam ? `${myTeam.name} · ${myTeamRank}e plaats` : ''}
		/>
		<StatCard
			label="Teams"
			value={String(data.teams.length)}
			detail="doen mee"
			class="col-span-2 sm:col-span-1"
		/>
	</div>
{/if}

<section class="card" aria-labelledby="standings-title">
	<div class="mb-2 flex items-baseline justify-between">
		<h2 id="standings-title" class="text-lg font-semibold">Stand teams</h2>
		<a href="/klassement" class="text-sm font-semibold text-brand-700 hover:underline">
			Volledig klassement
		</a>
	</div>
	{#if data.teams.length === 0}
		<p class="py-4 text-stone-600">Er zijn nog geen teams.</p>
	{:else}
		<TeamStandings teams={data.teams.slice(0, 5)} highlightTeamId={user.teamId} />
	{/if}
</section>
