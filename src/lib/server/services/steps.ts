import { and, eq } from 'drizzle-orm';
import { isIsoDate, todayIso, type IsoDate } from '$lib/shared/dates';
import { MAX_STEPS_PER_DAY } from '$lib/shared/steps';
import { db } from '../db';
import { stepEntries, type Settings } from '../db/schema';
import { getSettings } from './settings';

export type StepChange = { date: IsoDate; steps: number | null };
export type StepChangeResult = { date: IsoDate; ok: boolean; error?: string };

/** All entries of one participant as { '2026-12-14': 8500, … } */
export function getStepsByDate(userId: number): Record<IsoDate, number> {
	const rows = db
		.select({ date: stepEntries.date, steps: stepEntries.steps })
		.from(stepEntries)
		.where(eq(stepEntries.userId, userId))
		.all();
	return Object.fromEntries(rows.map((row) => [row.date, row.steps]));
}

/** Saves a batch of changes; each change succeeds or fails on its own. */
export function saveSteps(userId: number, changes: StepChange[]): StepChangeResult[] {
	const settings = getSettings();
	const today = todayIso();
	return db.transaction(() =>
		changes.map((change) => {
			const error = validateChange(change, settings, today);
			if (error) return { date: change.date, ok: false, error };
			writeChange(userId, change);
			return { date: change.date, ok: true };
		})
	);
}

/** Returns why a date can't be edited, or null when it can. */
export function whyDateIsLocked(date: IsoDate, settings: Settings, today: IsoDate): string | null {
	if (settings.entryLocked) return 'De invoer is gesloten';
	if (!isIsoDate(date)) return 'Ongeldige datum';
	if (date < settings.startDate || date > settings.endDate) return 'Buiten de challenge';
	if (date > today) return 'Deze dag is nog niet geweest';
	return null;
}

function validateChange(change: StepChange, settings: Settings, today: IsoDate): string | null {
	const lockReason = whyDateIsLocked(change.date, settings, today);
	if (lockReason) return lockReason;
	const { steps } = change;
	if (steps !== null && (!Number.isInteger(steps) || steps < 0 || steps > MAX_STEPS_PER_DAY)) {
		return 'Ongeldig aantal stappen';
	}
	return null;
}

function writeChange(userId: number, { date, steps }: StepChange): void {
	if (steps === null) {
		db.delete(stepEntries)
			.where(and(eq(stepEntries.userId, userId), eq(stepEntries.date, date)))
			.run();
		return;
	}
	db.insert(stepEntries)
		.values({ userId, date, steps })
		.onConflictDoUpdate({
			target: [stepEntries.userId, stepEntries.date],
			set: { steps, updatedAt: new Date().toISOString() }
		})
		.run();
}
