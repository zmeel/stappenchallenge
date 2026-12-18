<script lang="ts">
	import type { TeamStanding } from '#lib/server/services/leaderboard.ts';
	import { formatSteps } from '#lib/shared/steps.ts';
	import RankBadge from './RankBadge.svelte';

	let {
		teams,
		highlightTeamId = null
	}: { teams: TeamStanding[]; highlightTeamId?: number | null } = $props();

	let leaderTotal = $derived(Math.max(1, ...teams.map((team) => team.totalSteps)));
</script>

<ol class="divide-y divide-stone-100">
	{#each teams as team, index (team.id)}
		<li
			class="{team.id === highlightTeamId ? 'bg-brand-50/60' : ''} -mx-5 px-5 py-3 sm:-mx-6 sm:px-6"
		>
			<a href="/teams/{team.id}" class="group flex items-center gap-3">
				<RankBadge rank={index + 1} />
				<div class="min-w-0 flex-1">
					<div class="flex items-baseline justify-between gap-3">
						<span
							class="truncate font-semibold text-stone-900 group-hover:text-brand-700 group-hover:underline"
						>
							{team.name}
							{#if team.id === highlightTeamId}<span
									class="ml-1 text-xs font-medium text-brand-700"
								>
									(jouw team)
								</span>{/if}
						</span>
						<span class="numeric shrink-0 font-semibold">{formatSteps(team.totalSteps)}</span>
					</div>
					<div class="mt-1.5 flex items-center gap-3">
						<div class="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-100" aria-hidden="true">
							<div
								class="h-full rounded-full bg-brand-500"
								style="width: {(team.totalSteps / leaderTotal) * 100}%"
							></div>
						</div>
						<span class="numeric shrink-0 text-xs text-stone-500">
							{team.memberCount}
							{team.memberCount === 1 ? 'lid' : 'leden'} · gem. {formatSteps(team.averagePerMember)}
						</span>
					</div>
				</div>
			</a>
		</li>
	{/each}
</ol>
