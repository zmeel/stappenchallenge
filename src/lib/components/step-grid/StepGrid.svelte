<script lang="ts">
	import { untrack } from 'svelte';
	import { navigationTarget, type CalendarWeek } from '#lib/shared/calendar.ts';
	import { WEEKDAY_LABELS, type IsoDate } from '#lib/shared/dates.ts';
	import { formatSteps } from '#lib/shared/steps.ts';
	import StepCell from './StepCell.svelte';
	import StepSummary from './StepSummary.svelte';
	import { StepGridState } from './StepGridState.svelte';

	let { weeks, steps }: { weeks: CalendarWeek[]; steps: Record<IsoDate, number> } = $props();

	const grid = untrack(() => new StepGridState(editableDatesOf(weeks), steps));
	let container: HTMLDivElement;

	let challengeDates = $derived(
		weeks.flatMap((week) => week.days).filter((day) => day.state !== 'outside')
	);
	let total = $derived(sumSteps(challengeDates.map((day) => day.date)));
	let daysSoFar = $derived(challengeDates.filter((day) => day.state !== 'future'));
	let filledDays = $derived(daysSoFar.filter((day) => hasEntry(day.date)).length);
	let hasUpcomingWeeks = $derived(weeks.some(isUpcoming));
	let missingDates = $derived(grid.missingDates());

	function editableDatesOf(calendar: CalendarWeek[]): IsoDate[] {
		return calendar
			.flatMap((week) => week.days)
			.filter((day) => day.state === 'editable')
			.map((day) => day.date);
	}

	function sumSteps(dates: IsoDate[]): number {
		return dates.reduce((sum, date) => sum + grid.stepsOn(date, steps), 0);
	}

	/** Weeks that haven't started yet are hidden on small screens to keep the list short. */
	function isUpcoming(week: CalendarWeek): boolean {
		return week.days.every((day) => day.state === 'future' || day.state === 'outside');
	}

	function hasEntry(date: IsoDate): boolean {
		const cell = grid.cells.get(date);
		return cell ? cell.saved !== null : steps[date] !== undefined;
	}

	function focusDate(date: IsoDate): boolean {
		const input = container.querySelector<HTMLInputElement>(`input[data-date="${date}"]`);
		input?.focus();
		return input !== null;
	}

	/** Left/right only leave the cell when the caret is at the edge, like editing in Excel. */
	function caretAllowsMove(input: HTMLInputElement, key: string): boolean {
		if (input.selectionStart !== input.selectionEnd)
			return key !== 'ArrowLeft' && key !== 'ArrowRight';
		if (key === 'ArrowLeft') return input.selectionStart === 0;
		if (key === 'ArrowRight') return input.selectionEnd === input.value.length;
		return true;
	}

	function handleKeydown(event: KeyboardEvent) {
		const input = event.target as HTMLInputElement;
		const date = input.dataset?.date;
		if (!date) return;
		if (event.key === 'Escape') return grid.revert(date);
		if (!caretAllowsMove(input, event.key)) return;
		const isWide = window.matchMedia('(min-width: 640px)').matches;
		const target = navigationTarget(date, event.key, event.shiftKey, isWide);
		if (target === null) return;
		event.preventDefault();
		if (!focusDate(target) && event.key === 'Enter') input.blur();
	}

	async function handlePaste(event: ClipboardEvent) {
		const date = (event.target as HTMLInputElement).dataset?.date;
		const text = event.clipboardData?.getData('text') ?? '';
		if (!date || !/[\t\n]/.test(text.trim())) return;
		event.preventDefault();
		const lastDate = await grid.paste(date, text);
		if (lastDate) focusDate(lastDate);
	}
</script>

<StepSummary
	{total}
	{filledDays}
	totalDays={daysSoFar.length}
	{missingDates}
	onJumpTo={focusDate}
/>

<!-- Keyboard and paste events bubble up from the cell inputs. -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	bind:this={container}
	onkeydown={handleKeydown}
	onpaste={handlePaste}
	class="space-y-4 sm:space-y-2"
>
	<div
		class="sticky top-16 z-10 hidden grid-cols-[6.5rem_repeat(7,minmax(0,1fr))_6.5rem] gap-2 bg-canvas py-2 text-xs font-semibold text-stone-500 sm:grid"
		aria-hidden="true"
	>
		<span class="px-1">Week</span>
		{#each WEEKDAY_LABELS as label (label)}<span class="px-2.5">{label}</span>{/each}
		<span class="px-1 text-right">Totaal</span>
	</div>

	{#each weeks as week (week.weekNumber)}
		<section
			class="card p-3 sm:grid {isUpcoming(week)
				? 'hidden'
				: ''} sm:grid-cols-[6.5rem_repeat(7,minmax(0,1fr))_6.5rem] sm:items-start sm:gap-2 sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none"
			aria-label="Week {week.weekNumber}, {week.rangeLabel}"
		>
			<header class="mb-2 flex items-baseline justify-between px-1 sm:mb-0 sm:block sm:pt-2">
				<h2 class="text-sm font-semibold text-stone-900">Week {week.weekNumber}</h2>
				<p class="text-xs text-stone-500">{week.rangeLabel}</p>
				<p class="numeric text-sm font-semibold text-stone-700 sm:hidden">
					{formatSteps(sumSteps(week.days.map((day) => day.date)))}
				</p>
			</header>
			<div class="space-y-1.5 sm:contents">
				{#each week.days as day (day.date)}
					<StepCell
						{day}
						cell={grid.cells.get(day.date)}
						readOnlySteps={steps[day.date]}
						onInput={(text) => grid.setText(day.date, text)}
						onCommit={() => grid.commit(day.date)}
					/>
				{/each}
			</div>
			<p class="numeric hidden pt-3 pr-1 text-right text-sm font-semibold text-stone-700 sm:block">
				{formatSteps(sumSteps(week.days.map((day) => day.date)))}
			</p>
		</section>
	{/each}
	{#if hasUpcomingWeeks}
		<p class="px-1 text-center text-sm text-stone-500 sm:hidden">
			Volgende weken verschijnen hier zodra ze begonnen zijn.
		</p>
	{/if}
</div>
