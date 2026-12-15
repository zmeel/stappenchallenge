import { eq } from 'drizzle-orm';
import { randomBytes } from 'node:crypto';
import { db } from '../db';
import { settings } from '../db/schema';

const SETTINGS_ID = 1;

/** The site-wide invite code needed to register; created on first use. */
export function getInviteCode(): string {
	const existing = db.select().from(settings).where(eq(settings.id, SETTINGS_ID)).get();
	if (existing) return existing.inviteCode;
	const inviteCode = generateInviteCode();
	db.insert(settings).values({ id: SETTINGS_ID, inviteCode }).run();
	return inviteCode;
}

export function setInviteCode(inviteCode: string): void {
	getInviteCode();
	db.update(settings).set({ inviteCode }).where(eq(settings.id, SETTINGS_ID)).run();
}

export function inviteCodeMatches(code: string): boolean {
	return normalizeCode(code) === normalizeCode(getInviteCode());
}

export function generateInviteCode(): string {
	return randomBytes(4).toString('hex').toUpperCase();
}

function normalizeCode(code: string): string {
	return code.trim().toUpperCase();
}
