import { and, eq } from 'drizzle-orm';
import { dayState, type DayState } from '#lib/shared/calendar.ts';
import { isIsoDate, todayIso, type IsoDate } from '#lib/shared/dates.ts';
import { MAX_STEPS_PER_DAY } from '#lib/shared/steps.ts';
import { db } from '../db';
import { stepEntries, type Challenge } from '../db/schema';
import { getActiveChallenge } from './challenges';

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

/** Saves a batch of changes within the active challenge; each change succeeds or fails on its own. */
export function saveSteps(userId: number, changes: StepChange[]): StepChangeResult[] {
	const challenge = getActiveChallenge();
	const today = todayIso();
	return db.transaction(() =>
		changes.map((change) => {
			const error = validateChange(change, challenge, today);
			if (error) return { date: change.date, ok: false, error };
			writeChange(userId, change);
			return { date: change.date, ok: true };
		})
	);
}

const LOCK_MESSAGES: Record<Exclude<DayState, 'editable'>, string> = {
	outside: 'Buiten de challenge',
	future: 'Deze dag is nog niet geweest',
	locked: 'De invoer is gesloten'
};

/** Returns why a date can't be edited, or null when it can. */
export function whyDateIsLocked(
	date: IsoDate,
	challenge: Challenge,
	today: IsoDate
): string | null {
	if (!isIsoDate(date)) return 'Ongeldige datum';
	const state = dayState(date, challenge, today);
	return state === 'editable' ? null : LOCK_MESSAGES[state];
}

function validateChange(change: StepChange, challenge: Challenge, today: IsoDate): string | null {
	const lockReason = whyDateIsLocked(change.date, challenge, today);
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
