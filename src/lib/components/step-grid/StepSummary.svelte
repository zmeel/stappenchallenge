<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { formatLongDate, type IsoDate } from '#lib/shared/dates.ts';
	import { formatSteps } from '#lib/shared/steps.ts';

	type Props = {
		total: number;
		filledDays: number;
		totalDays: number;
		missingDates: IsoDate[];
		onJumpTo: (date: IsoDate) => void;
	};
	let { total, filledDays, totalDays, missingDates, onJumpTo }: Props = $props();

	let progress = $derived(totalDays === 0 ? 0 : Math.round((filledDays / totalDays) * 100));
</script>

<div class="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-[1fr_1fr_1.4fr] sm:gap-4">
	<div class="card">
		<p class="eyebrow">Jouw totaal</p>
		<p class="numeric mt-2 text-3xl font-bold tracking-tight">{formatSteps(total)}</p>
		<p class="mt-1 text-sm text-stone-500">
			{filledDays > 0
				? `gemiddeld ${formatSteps(Math.round(total / filledDays))} per dag`
				: 'stappen'}
		</p>
	</div>
	<div class="card">
		<p class="eyebrow">Ingevuld</p>
		<p class="numeric mt-2 text-3xl font-bold tracking-tight">
			{filledDays}<span class="text-lg font-semibold text-stone-400"> / {totalDays}</span>
		</p>
		<p class="mt-1 text-sm text-stone-500">dagen tot en met vandaag</p>
		<div
			class="mt-3 h-2 overflow-hidden rounded-full bg-stone-100"
			role="progressbar"
			aria-valuenow={progress}
			aria-valuemin={0}
			aria-valuemax={100}
			aria-label="Dagen ingevuld"
		>
			<div class="h-full rounded-full bg-brand-500 transition-all" style="width: {progress}%"></div>
		</div>
	</div>
	<div
		class="card col-span-2 flex flex-col justify-between gap-3 sm:col-span-1 {missingDates.length >
		0
			? 'border-amber-300 bg-amber-50'
			: ''}"
	>
		{#if missingDates.length > 0}
			<div>
				<p class="eyebrow text-amber-800">Nog in te vullen</p>
				<p class="mt-2 font-semibold text-stone-900">
					{missingDates.length}
					{missingDates.length === 1 ? 'dag' : 'dagen'} zonder stappen
				</p>
				<p class="mt-0.5 text-sm text-stone-600">Eerste: {formatLongDate(missingDates[0])}</p>
			</div>
			<button class="btn-secondary self-start" onclick={() => onJumpTo(missingDates[0])}>
				Ga naar eerste lege dag <Icon name="arrowRight" size={16} />
			</button>
		{:else}
			<div>
				<p class="eyebrow text-brand-700">Helemaal bij</p>
				<p class="mt-2 font-semibold text-stone-900">
					Alle dagen tot en met vandaag zijn ingevuld.
				</p>
				<p class="mt-0.5 text-sm text-stone-600">Lekker bezig! 👟</p>
			</div>
		{/if}
	</div>
</div>
