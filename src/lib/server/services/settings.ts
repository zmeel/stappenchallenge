import { eq } from 'drizzle-orm';
import { randomBytes } from 'node:crypto';
import { addDays, todayIso } from '$lib/shared/dates';
import { db } from '../db';
import { settings, type Settings } from '../db/schema';

const SETTINGS_ID = 1;

export type EditableSettings = Omit<Settings, 'id'>;

/** Returns the single settings row, creating sensible defaults on first use. */
export function getSettings(): Settings {
	const existing = db.select().from(settings).where(eq(settings.id, SETTINGS_ID)).get();
	if (existing) return existing;
	const defaults = { id: SETTINGS_ID, ...defaultSettings() };
	db.insert(settings).values(defaults).run();
	return defaults;
}

export function updateSettings(values: EditableSettings): void {
	getSettings();
	db.update(settings).set(values).where(eq(settings.id, SETTINGS_ID)).run();
}

export function inviteCodeMatches(code: string): boolean {
	return normalizeCode(code) === normalizeCode(getSettings().inviteCode);
}

export function generateInviteCode(): string {
	return randomBytes(4).toString('hex').toUpperCase();
}

function defaultSettings(): EditableSettings {
	const today = todayIso();
	return {
		maxTeamSize: 5,
		startDate: today,
		endDate: addDays(today, 27),
		inviteCode: generateInviteCode(),
		entryLocked: false
	};
}

function normalizeCode(code: string): string {
	return code.trim().toUpperCase();
}
