<script lang="ts">
	import type { ParticipantStanding } from '#lib/server/services/leaderboard.ts';
	import { formatSteps } from '#lib/shared/steps.ts';
	import RankBadge from './RankBadge.svelte';

	type Props = { participants: ParticipantStanding[]; highlightUserId?: number | null };
	let { participants, highlightUserId = null }: Props = $props();
</script>

<ol class="divide-y divide-stone-100">
	{#each participants as participant, index (participant.id)}
		{@const isMe = participant.id === highlightUserId}
		<li
			class="-mx-5 flex items-center gap-3 px-5 py-3 sm:-mx-6 sm:px-6 {isMe
				? 'bg-brand-50/60'
				: ''}"
		>
			<RankBadge rank={index + 1} />
			<div class="min-w-0 flex-1">
				<p class="truncate font-semibold text-stone-900">
					{participant.name}
					{#if isMe}<span class="ml-1 text-xs font-medium text-brand-700">(jij)</span>{/if}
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
