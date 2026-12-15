<script lang="ts">
	import Leaderboard from '$lib/components/Leaderboard.svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';

	let { data } = $props();
</script>

<svelte:head><title>Klassement · Stap</title></svelte:head>

<PageHeader
	title="Klassement"
	subtitle="{data.challengeName}: teams staan gerangschikt op het totaal aantal stappen van alle leden."
>
	{#snippet actions()}
		{#if data.hasArchive}
			<a href="/archief" class="btn-secondary">Eerdere challenges</a>
		{/if}
	{/snippet}
</PageHeader>

<Leaderboard
	teams={data.teams}
	participants={data.participants}
	highlightTeamId={data.user?.teamId ?? null}
	highlightUserId={data.user?.id ?? null}
/>
