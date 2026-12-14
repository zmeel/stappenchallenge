import { addDays, formatDayMonth, weeksCovering, type IsoDate } from './dates';

export type DayState = 'editable' | 'future' | 'outside' | 'locked';

export type CalendarDay = { date: IsoDate; state: DayState; isToday: boolean };
export type CalendarWeek = { weekNumber: number; rangeLabel: string; days: CalendarDay[] };

type Period = { startDate: IsoDate; endDate: IsoDate; entryLocked: boolean };

/** The challenge period as whole weeks, with per day whether it can be edited. */
export function buildCalendar(period: Period, today: IsoDate): CalendarWeek[] {
	return weeksCovering(period.startDate, period.endDate).map((dates) => ({
		weekNumber: isoWeekNumber(dates[0]),
		rangeLabel: `${formatDayMonth(dates[0])} – ${formatDayMonth(dates[6])}`,
		days: dates.map((date) => ({
			date,
			state: dayState(date, period, today),
			isToday: date === today
		}))
	}));
}

export function dayState(date: IsoDate, period: Period, today: IsoDate): DayState {
	if (date < period.startDate || date > period.endDate) return 'outside';
	if (date > today) return 'future';
	if (period.entryLocked) return 'locked';
	return 'editable';
}

/** ISO-8601 week number (weeks start on Monday, week 1 contains January 4th). */
export function isoWeekNumber(date: IsoDate): number {
	const thursday = addDays(date, 3 - ((new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7));
	const firstOfYear = `${thursday.slice(0, 4)}-01-01`;
	const dayOfYear = (Date.parse(thursday) - Date.parse(firstOfYear)) / 86_400_000;
	return Math.floor(dayOfYear / 7) + 1;
}

/** Where keyboard navigation goes from `date`; null when the key isn't a navigation key. */
export function navigationTarget(
	date: IsoDate,
	key: string,
	shift: boolean,
	isWide: boolean
): IsoDate | null {
	const rowStep = isWide ? 7 : 1;
	const offsets: Record<string, number> = {
		ArrowLeft: -1,
		ArrowRight: 1,
		ArrowUp: -rowStep,
		ArrowDown: rowStep,
		Enter: shift ? -rowStep : rowStep
	};
	return key in offsets ? addDays(date, offsets[key]) : null;
}
