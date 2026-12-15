import type { Cookies } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { createHash, randomBytes } from 'node:crypto';
import { db } from '../db';
import { sessions, users, type User } from '../db/schema';
import { currentTeamIdOf } from '../services/teams';

export const SESSION_COOKIE = 'stap_session';
const DAY_MS = 24 * 60 * 60 * 1000;
const SESSION_LIFETIME_MS = 30 * DAY_MS;
const RENEW_THRESHOLD_MS = 15 * DAY_MS;

/** The logged-in user; teamId is their team in the active challenge. */
export type SessionUser = Omit<User, 'passwordHash'> & { teamId: number | null };

export function createSession(userId: number): { token: string; expiresAt: Date } {
	const token = randomBytes(32).toString('base64url');
	const expiresAt = new Date(Date.now() + SESSION_LIFETIME_MS);
	db.insert(sessions)
		.values({ id: hashToken(token), userId, expiresAt })
		.run();
	return { token, expiresAt };
}

/** Returns the session's user, or null. Extends sessions that are halfway expired. */
export function validateSession(token: string): { user: SessionUser; expiresAt: Date } | null {
	const row = findSessionWithUser(hashToken(token));
	if (!row) return null;
	if (row.expiresAt.getTime() < Date.now()) {
		db.delete(sessions).where(eq(sessions.id, row.sessionId)).run();
		return null;
	}
	const expiresAt = renewIfNeeded(row.sessionId, row.expiresAt);
	return { user: row.user, expiresAt };
}

export function invalidateSession(token: string): void {
	db.delete(sessions)
		.where(eq(sessions.id, hashToken(token)))
		.run();
}

export function invalidateAllSessionsOf(userId: number): void {
	db.delete(sessions).where(eq(sessions.userId, userId)).run();
}

export function setSessionCookie(cookies: Cookies, token: string, expiresAt: Date): void {
	cookies.set(SESSION_COOKIE, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		expires: expiresAt
	});
}

export function deleteSessionCookie(cookies: Cookies): void {
	cookies.delete(SESSION_COOKIE, { path: '/' });
}

function hashToken(token: string): string {
	return createHash('sha256').update(token).digest('hex');
}

function findSessionWithUser(sessionId: string) {
	const row = db
		.select({ sessionId: sessions.id, expiresAt: sessions.expiresAt, user: users })
		.from(sessions)
		.innerJoin(users, eq(sessions.userId, users.id))
		.where(eq(sessions.id, sessionId))
		.get();
	if (!row) return null;
	const { passwordHash: _passwordHash, ...user } = row.user;
	return { ...row, user: { ...user, teamId: currentTeamIdOf(user.id) } };
}

function renewIfNeeded(sessionId: string, expiresAt: Date): Date {
	if (expiresAt.getTime() - Date.now() > RENEW_THRESHOLD_MS) return expiresAt;
	const renewed = new Date(Date.now() + SESSION_LIFETIME_MS);
	db.update(sessions).set({ expiresAt: renewed }).where(eq(sessions.id, sessionId)).run();
	return renewed;
}
