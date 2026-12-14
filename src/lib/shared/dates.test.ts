import { describe, expect, it } from 'vitest';
import { addDays, isIsoDate, todayIso, weekdayIndex, weeksCovering } from './dates';

describe('dates', () => {
	it('adds days across month boundaries', () => {
		expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
		expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
	});

	it('uses Monday as the first day of the week', () => {
		expect(weekdayIndex('2026-12-14')).toBe(0); // Monday
		expect(weekdayIndex('2026-12-20')).toBe(6); // Sunday
	});

	it('covers a period with whole weeks', () => {
		const weeks = weeksCovering('2026-12-16', '2026-12-22');
		expect(weeks).toHaveLength(2);
		expect(weeks[0][0]).toBe('2026-12-14');
		expect(weeks[1][6]).toBe('2026-12-27');
	});

	it('determines today in Amsterdam time', () => {
		expect(todayIso(new Date('2026-12-14T23:30:00Z'))).toBe('2026-12-15');
	});

	it('validates ISO dates', () => {
		expect(isIsoDate('2026-02-30')).toBe(false);
		expect(isIsoDate('2026-02-28')).toBe(true);
	});
});
