import { describe, expect, it } from 'vitest';
import { buildCalendar, dayState, isoWeekNumber, navigationTarget } from './calendar';

const period = { startDate: '2026-12-16', endDate: '2026-12-31', entryLocked: false };

describe('calendar', () => {
	it('computes ISO week numbers', () => {
		expect(isoWeekNumber('2026-12-14')).toBe(51);
		expect(isoWeekNumber('2027-01-01')).toBe(53);
		expect(isoWeekNumber('2027-01-04')).toBe(1);
	});

	it('marks days outside, future and editable', () => {
		const today = '2026-12-20';
		expect(dayState('2026-12-15', period, today)).toBe('outside');
		expect(dayState('2026-12-20', period, today)).toBe('editable');
		expect(dayState('2026-12-21', period, today)).toBe('future');
		expect(dayState('2026-12-20', { ...period, entryLocked: true }, today)).toBe('locked');
	});

	it('builds whole weeks covering the period', () => {
		const weeks = buildCalendar(period, '2026-12-20');
		expect(weeks.map((week) => week.weekNumber)).toEqual([51, 52, 53]);
		expect(weeks[0].days[6]).toMatchObject({ date: '2026-12-20', isToday: true });
	});

	it('navigates like a spreadsheet', () => {
		expect(navigationTarget('2026-12-16', 'Enter', false, true)).toBe('2026-12-23');
		expect(navigationTarget('2026-12-16', 'Enter', false, false)).toBe('2026-12-17');
		expect(navigationTarget('2026-12-16', 'ArrowLeft', false, true)).toBe('2026-12-15');
		expect(navigationTarget('2026-12-16', 'a', false, true)).toBeNull();
	});
});
