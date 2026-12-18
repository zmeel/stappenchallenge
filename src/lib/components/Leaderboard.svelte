<script lang="ts">
	import type { ParticipantStanding, TeamStanding } from '#lib/server/services/leaderboard.ts';
	import ParticipantStandings from './ParticipantStandings.svelte';
	import TeamStandings from './TeamStandings.svelte';

	type Props = {
		teams: TeamStanding[];
		participants: ParticipantStanding[];
		highlightTeamId?: number | null;
		highlightUserId?: number | null;
	};
	let { teams, participants, highlightTeamId = null, highlightUserId = null }: Props = $props();

	// On small screens the two lists are tabs; on large screens they sit side by side.
	let view = $state<'teams' | 'deelnemers'>('teams');
	const tabs = [
		{ value: 'teams', label: 'Teams' },
		{ value: 'deelnemers', label: 'Deelnemers' }
	] as const;
</script>

<div
	class="mb-4 inline-flex rounded-xl bg-stone-200/70 p-1 lg:hidden"
	role="tablist"
	aria-label="Klassement"
>
	{#each tabs as tab (tab.value)}
		<button
			role="tab"
			aria-selected={view === tab.value}
			class="min-h-10 rounded-lg px-4 text-sm font-semibold {view === tab.value
				? 'bg-white text-stone-900 shadow-sm'
				: 'text-stone-600'}"
			onclick={() => (view = tab.value)}
		>
			{tab.label}
		</button>
	{/each}
</div>

<div class="grid gap-6 lg:grid-cols-2">
	<section class="card {view === 'teams' ? '' : 'hidden lg:block'}" aria-labelledby="teams-title">
		<h2 id="teams-title" class="mb-2 text-lg font-semibold">Teams</h2>
		{#if teams.length === 0}
			<p class="py-4 text-stone-600">Er zijn nog geen teams.</p>
		{:else}
			<TeamStandings {teams} {highlightTeamId} />
		{/if}
	</section>

	<section
		class="card {view === 'deelnemers' ? '' : 'hidden lg:block'}"
		aria-labelledby="participants-title"
	>
		<h2 id="participants-title" class="mb-2 text-lg font-semibold">Deelnemers</h2>
		{#if participants.length === 0}
			<p class="py-4 text-stone-600">Er zijn nog geen deelnemers.</p>
		{:else}
			<ParticipantStandings {participants} {highlightUserId} />
		{/if}
	</section>
</div>
