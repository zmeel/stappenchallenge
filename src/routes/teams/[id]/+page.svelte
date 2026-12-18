<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '#lib/components/Icon.svelte';
	import RankBadge from '#lib/components/RankBadge.svelte';
	import StatCard from '#lib/components/StatCard.svelte';
	import { trackSubmitting } from '#lib/components/forms.ts';
	import { formatDayMonth, WEEKDAY_LABELS, weekdayIndex } from '#lib/shared/dates.ts';
	import { formatSteps } from '#lib/shared/steps.ts';

	let { data, form } = $props();
	let editing = $state(false);
	let submitting = $state(false);

	function stopEditingOnSuccess(busy: boolean) {
		submitting = busy;
		if (!busy && !form?.error) editing = false;
	}
</script>

<svelte:head><title>{data.team.name} · Stap</title></svelte:head>

<div class="mb-6 sm:mb-8">
	<p class="eyebrow">
		Team · {data.challenge.name}
		{#if !data.challenge.isActive}
			· <a href="/archief/{data.challenge.id}" class="text-brand-700 hover:underline">archief</a>
		{/if}
	</p>
	{#if editing}
		<form
			method="POST"
			action="?/rename"
			class="mt-2 flex max-w-xl flex-col gap-2 sm:flex-row"
			use:enhance={trackSubmitting(stopEditingOnSuccess, false)}
		>
			<label for="team-name" class="sr-only">Nieuwe teamnaam</label>
			<!-- svelte-ignore a11y_autofocus -->
			<input
				id="team-name"
				name="name"
				class="input text-lg font-semibold"
				value={form?.name ?? data.team.name}
				maxlength={40}
				required
				autofocus
				aria-invalid={form?.error ? 'true' : undefined}
				aria-describedby={form?.error ? 'team-name-error' : undefined}
			/>
			<div class="flex gap-2">
				<button class="btn-primary" disabled={submitting}>Opslaan</button>
				<button type="button" class="btn-secondary" onclick={() => (editing = false)}>
					Annuleren
				</button>
			</div>
		</form>
		{#if form?.error}<p id="team-name-error" class="mt-2 text-sm text-red-700">{form.error}</p>{/if}
	{:else}
		<div class="mt-1 flex flex-wrap items-center gap-3">
			<h1 class="text-2xl font-bold tracking-tight sm:text-3xl">{data.team.name}</h1>
			{#if data.isMember}
				<button class="btn-ghost min-h-9 px-2.5 text-stone-600" onclick={() => (editing = true)}>
					<Icon name="pencil" size={16} /> Naam wijzigen
				</button>
			{/if}
		</div>
		{#if form?.renamed}<p class="mt-2 text-sm text-brand-700" role="status">
				Teamnaam opgeslagen.
			</p>{/if}
	{/if}
</div>

<div class="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
	<StatCard label="Totaal stappen" value={formatSteps(data.team.totalSteps)} />
	<StatCard label="Positie" value="{data.rank}e" detail="van {data.teamCount} teams" />
	<StatCard
		label="Gemiddeld per lid"
		value={formatSteps(data.team.averagePerMember)}
		detail="{data.team.memberCount} leden"
		class="col-span-2 sm:col-span-1"
	/>
</div>

<section class="card overflow-hidden p-0 sm:p-0" aria-labelledby="members-title">
	<h2 id="members-title" class="border-b border-stone-200 px-5 py-4 text-lg font-semibold">
		Leden
	</h2>
	{#if data.members.length === 0}
		<p class="px-5 py-6 text-stone-600">Dit team heeft nog geen leden.</p>
	{:else}
		<div class="overflow-x-auto">
			<table class="numeric w-full text-sm">
				<thead class="bg-stone-50 text-left text-xs text-stone-500">
					<tr>
						<th scope="col" class="px-5 py-3 font-semibold">Deelnemer</th>
						{#each data.recentDates as date (date)}
							<th scope="col" class="hidden px-2 py-3 text-right font-semibold lg:table-cell">
								<span class="block">{WEEKDAY_LABELS[weekdayIndex(date)]}</span>
								<span class="font-normal">{formatDayMonth(date)}</span>
							</th>
						{/each}
						<th scope="col" class="px-5 py-3 text-right font-semibold">Totaal</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-stone-100">
					{#each data.members as member, index (member.id)}
						<tr>
							<td class="px-5 py-3">
								<div class="flex items-center gap-3">
									<RankBadge rank={index + 1} />
									<span class="font-medium text-stone-900">{member.name}</span>
								</div>
							</td>
							{#each data.recentDates as date (date)}
								{@const steps = data.recentSteps[member.id]?.[date]}
								<td
									class="hidden px-2 py-3 text-right lg:table-cell {steps === undefined
										? 'text-stone-400'
										: 'text-stone-700'}"
								>
									{steps === undefined ? '–' : formatSteps(steps)}
								</td>
							{/each}
							<td class="px-5 py-3 text-right font-semibold">{formatSteps(member.totalSteps)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</section>

<p class="mt-6">
	<a
		href={data.challenge.isActive ? '/klassement' : `/archief/${data.challenge.id}`}
		class="text-sm font-semibold text-brand-700 hover:underline"
	>
		← Naar het klassement
	</a>
</p>
