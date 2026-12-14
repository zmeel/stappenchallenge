/** All dates are ISO strings (YYYY-MM-DD) in the Europe/Amsterdam timezone. */
export type IsoDate = string;

const TIME_ZONE = 'Europe/Amsterdam';
const DAY_MS = 24 * 60 * 60 * 1000;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const WEEKDAY_LABELS = ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'];

export function isIsoDate(value: string): boolean {
	return ISO_DATE_PATTERN.test(value) && toIsoDate(parseIsoDate(value)) === value;
}

export function todayIso(now = new Date()): IsoDate {
	return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(now);
}

export function addDays(date: IsoDate, days: number): IsoDate {
	return toIsoDate(new Date(parseIsoDate(date).getTime() + days * DAY_MS));
}

/** Monday = 0 … Sunday = 6 */
export function weekdayIndex(date: IsoDate): number {
	return (parseIsoDate(date).getUTCDay() + 6) % 7;
}

export function startOfWeek(date: IsoDate): IsoDate {
	return addDays(date, -weekdayIndex(date));
}

export function datesBetween(start: IsoDate, end: IsoDate): IsoDate[] {
	const dates: IsoDate[] = [];
	for (let date = start; date <= end; date = addDays(date, 1)) dates.push(date);
	return dates;
}

/** Splits a period into whole weeks (Mon–Sun); days outside the period are still included. */
export function weeksCovering(start: IsoDate, end: IsoDate): IsoDate[][] {
	const weeks: IsoDate[][] = [];
	for (let monday = startOfWeek(start); monday <= end; monday = addDays(monday, 7)) {
		weeks.push(datesBetween(monday, addDays(monday, 6)));
	}
	return weeks;
}

export function formatDayMonth(date: IsoDate): string {
	return new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'short', timeZone: 'UTC' })
		.format(parseIsoDate(date))
		.replace('.', '');
}

export function formatLongDate(date: IsoDate): string {
	const options = { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' } as const;
	return new Intl.DateTimeFormat('nl-NL', options).format(parseIsoDate(date));
}

function parseIsoDate(date: IsoDate): Date {
	return new Date(`${date}T00:00:00Z`);
}

function toIsoDate(date: Date): IsoDate {
	return date.toISOString().slice(0, 10);
}
