import { eq } from 'drizzle-orm';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { db } from '../db';
import { settings } from '../db/schema';

const SETTINGS_ID = 1;
export const MIN_ADMIN_SETUP_CODE_LENGTH = 8;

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

/**
 * The code from STAP_ADMIN_SETUP_CODE that the very first account must enter. Without it,
 * whoever reaches a fresh installation first would become admin.
 */
export function adminSetupCode(): string | null {
	const code = process.env.STAP_ADMIN_SETUP_CODE?.trim() ?? '';
	return code.length >= MIN_ADMIN_SETUP_CODE_LENGTH ? code : null;
}

export function adminSetupCodeMatches(code: string): boolean {
	const expected = adminSetupCode();
	return expected !== null && sameText(code.trim(), expected);
}

// Comparing hashes keeps the comparison constant-time, whatever the lengths.
function sameText(a: string, b: string): boolean {
	const digest = (text: string) => createHash('sha256').update(text).digest();
	return timingSafeEqual(digest(a), digest(b));
}
