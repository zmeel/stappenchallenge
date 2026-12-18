<script lang="ts">
	import Leaderboard from '#lib/components/Leaderboard.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import { formatLongDate } from '#lib/shared/dates.ts';

	let { data } = $props();
	let { challenge } = $derived(data);
	let myTeamId = $derived(data.participants.find((p) => p.id === data.user?.id)?.teamId ?? null);
</script>

<svelte:head><title>{challenge.name} · Archief · Stap</title></svelte:head>

<p class="eyebrow mb-1">
	<a href="/archief" class="hover:text-brand-700 hover:underline">Archief</a>
</p>
<PageHeader
	title={challenge.name}
	subtitle="Eindstand · {formatLongDate(challenge.startDate)} {challenge.startDate.slice(
		0,
		4
	)} t/m {formatLongDate(challenge.endDate)} {challenge.endDate.slice(0, 4)}"
/>

<Leaderboard
	teams={data.teams}
	participants={data.participants}
	highlightTeamId={myTeamId}
	highlightUserId={data.user?.id ?? null}
/>
