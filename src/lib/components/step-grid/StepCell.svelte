<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import type { CalendarDay } from '#lib/shared/calendar.ts';
	import {
		formatDayMonth,
		formatLongDate,
		WEEKDAY_LABELS,
		weekdayIndex
	} from '#lib/shared/dates.ts';
	import { formatSteps } from '#lib/shared/steps.ts';
	import type { Cell } from './StepGridState.svelte';

	type Props = {
		day: CalendarDay;
		cell: Cell | undefined;
		readOnlySteps: number | undefined;
		onInput: (text: string) => void;
		onCommit: () => void;
	};
	let { day, cell, readOnlySteps, onInput, onCommit }: Props = $props();

	let inputId = $derived(`steps-${day.date}`);
	let errorId = $derived(`${inputId}-error`);
	let isMissing = $derived(cell !== undefined && cell.saved === null && cell.text.trim() === '');

	function cellClasses(current: Cell, missing: boolean): string {
		if (current.status === 'error') return 'border-red-500 bg-red-50';
		if (missing) return 'border-dashed border-amber-400 bg-amber-50/70';
		if (day.isToday) return 'border-brand-300 bg-white';
		return 'border-stone-200 bg-white';
	}
</script>

{#snippet dateLabel()}
	<span class="sm:hidden">{WEEKDAY_LABELS[weekdayIndex(day.date)]}</span>
	{formatDayMonth(day.date)}
{/snippet}

{#if day.state === 'outside'}
	<div class="hidden sm:block" aria-hidden="true"></div>
{:else if cell}
	<div class="flex flex-col gap-1">
		<div
			class="flex items-center gap-3 rounded-xl border px-3 py-1.5 transition focus-within:border-brand-600 focus-within:ring-3 focus-within:ring-brand-100 sm:block sm:px-2.5 {cellClasses(
				cell,
				isMissing
			)}"
		>
			<label
				for={inputId}
				class="flex w-24 shrink-0 items-center justify-between gap-1 text-xs text-stone-500 sm:w-auto"
			>
				<span class="whitespace-nowrap">{@render dateLabel()}</span>
				<span class="sr-only">: stappen op {formatLongDate(day.date)}</span>
				{#if cell.status === 'saving'}
					<span
						class="size-3.5 animate-spin rounded-full border-2 border-stone-300 border-t-brand-600"
						aria-hidden="true"
					></span>
					<span class="sr-only">wordt opgeslagen</span>
				{:else if cell.status === 'saved'}
					<Icon name="check" size={14} class="text-brand-600" />
					<span class="sr-only">opgeslagen</span>
				{:else if cell.status === 'error'}
					<Icon name="alert" size={14} class="text-red-600" />
				{:else if day.isToday}
					<span class="font-semibold text-brand-700">vandaag</span>
				{/if}
			</label>
			<input
				id={inputId}
				data-date={day.date}
				type="text"
				inputmode="numeric"
				enterkeyhint="next"
				autocomplete="off"
				placeholder={isMissing ? 'invullen' : ''}
				value={cell.text}
				aria-invalid={cell.status === 'error' ? 'true' : undefined}
				aria-describedby={cell.error ? errorId : undefined}
				class="numeric min-h-10 w-full min-w-0 bg-transparent text-right text-lg font-semibold text-stone-900 placeholder:text-sm placeholder:font-medium placeholder:text-amber-700 focus:outline-none focus-visible:outline-none sm:min-h-9"
				oninput={(event) => onInput(event.currentTarget.value)}
				onfocus={(event) => event.currentTarget.select()}
				onblur={onCommit}
			/>
		</div>
		{#if cell.error}
			<p id={errorId} class="px-1 text-xs text-red-700" role="alert">{cell.error}</p>
		{/if}
	</div>
{:else}
	<div
		class="{day.state === 'future'
			? 'hidden'
			: 'flex'} items-center gap-3 rounded-xl border border-stone-100 bg-stone-50 px-3 py-1.5 text-stone-400 sm:block sm:px-2.5"
	>
		<span class="flex w-24 shrink-0 items-center justify-between text-xs sm:w-auto">
			<span class="whitespace-nowrap">{@render dateLabel()}</span>
			<Icon name="lock" size={12} />
		</span>
		<span
			class="numeric block min-h-10 w-full text-right text-lg leading-10 font-semibold sm:min-h-9 sm:leading-9"
		>
			{readOnlySteps === undefined ? '' : formatSteps(readOnlySteps)}
		</span>
	</div>
{/if}
