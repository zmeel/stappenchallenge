<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import { formatDayMonth } from '#lib/shared/dates.ts';
	import { formatSteps } from '#lib/shared/steps.ts';

	let { data } = $props();
</script>

<svelte:head><title>Eerdere challenges · Stap</title></svelte:head>

<PageHeader title="Eerdere challenges" subtitle="De eindstand van alle afgelopen challenges." />

{#if data.challenges.length === 0}
	<div class="card text-stone-600">Er zijn nog geen afgelopen challenges.</div>
{:else}
	<ul class="grid gap-4 sm:grid-cols-2">
		{#each data.challenges as challenge (challenge.id)}
			<li>
				<a
					href="/archief/{challenge.id}"
					class="card group flex h-full flex-col gap-4 transition hover:border-brand-300"
				>
					<div>
						<p class="text-sm text-stone-500">
							{formatDayMonth(challenge.startDate)}
							{challenge.startDate.slice(0, 4)} – {formatDayMonth(challenge.endDate)}
							{challenge.endDate.slice(0, 4)}
						</p>
						<h2 class="mt-1 text-lg font-semibold group-hover:text-brand-700 group-hover:underline">
							{challenge.name}
						</h2>
					</div>
					<dl class="grid grid-cols-3 gap-3 text-sm">
						<div class="col-span-3 flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2">
							<Icon name="trophy" size={18} class="shrink-0 text-gold" />
							<dt class="sr-only">Winnaar</dt>
							<dd class="font-semibold text-stone-900">{challenge.winner?.name ?? 'Geen teams'}</dd>
						</div>
						<div class="col-span-2">
							<dt class="text-stone-500">Totaal</dt>
							<dd class="numeric font-semibold">{formatSteps(challenge.totalSteps)} stappen</dd>
						</div>
						<div>
							<dt class="text-stone-500">Deelnemers</dt>
							<dd class="numeric font-semibold">{challenge.participantCount}</dd>
						</div>
					</dl>
				</a>
			</li>
		{/each}
	</ul>
{/if}

<p class="mt-6">
	<a href="/klassement" class="text-sm font-semibold text-brand-700 hover:underline">
		← Naar het huidige klassement
	</a>
</p>
