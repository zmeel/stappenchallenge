import { and, asc, count, eq } from 'drizzle-orm';
import { failure, success, type Result } from '#lib/shared/result.ts';
import { generateTemporaryPassword, hashPassword, verifyPassword } from '../auth/password';
import { invalidateAllSessionsOf } from '../auth/session';
import { db } from '../db';
import { teamMembers, teams, users, type User } from '../db/schema';
import { adminSetupCode, adminSetupCodeMatches, inviteCodeMatches } from './settings';

export type Registration = {
	name: string;
	email: string;
	password: string;
	inviteCode: string;
	adminSetupCode: string;
};

export function isFirstUser(): boolean {
	const row = db.select({ total: count() }).from(users).get();
	return (row?.total ?? 0) === 0;
}

/** The very first account becomes admin: it needs the admin setup code instead of the invite code. */
export async function registerUser(input: Registration): Promise<Result<User>> {
	const firstUser = isFirstUser();
	const codeError = firstUser ? adminSetupCodeError(input) : inviteCodeError(input);
	if (codeError) return failure(codeError);
	const email = normalizeEmail(input.email);
	if (findUserByEmail(email)) return failure('Er bestaat al een account met dit e-mailadres');
	const passwordHash = await hashPassword(input.password);
	const user = db
		.insert(users)
		.values({ name: input.name.trim(), email, passwordHash, isAdmin: firstUser })
		.returning()
		.get();
	return success(user);
}

function adminSetupCodeError(input: Registration): string | null {
	if (adminSetupCode() === null) {
		return 'Stap is nog niet ingericht: zet STAP_ADMIN_SETUP_CODE (minstens 8 tekens) in .env en herstart de server';
	}
	return adminSetupCodeMatches(input.adminSetupCode) ? null : 'De beheerderscode klopt niet';
}

function inviteCodeError(input: Registration): string | null {
	return inviteCodeMatches(input.inviteCode) ? null : 'De uitnodigingscode klopt niet';
}

export async function authenticate(email: string, password: string): Promise<User | null> {
	const user = findUserByEmail(normalizeEmail(email));
	if (!user) {
		// Hash anyway, so the response time doesn't reveal which addresses have an account.
		await verifyPassword(await dummyPasswordHash(), password);
		return null;
	}
	return (await verifyPassword(user.passwordHash, password)) ? user : null;
}

let dummyHash: Promise<string> | undefined;

function dummyPasswordHash(): Promise<string> {
	dummyHash ??= hashPassword(generateTemporaryPassword());
	return dummyHash;
}

export async function changePassword(
	userId: number,
	currentPassword: string,
	newPassword: string
): Promise<Result> {
	const user = db.select().from(users).where(eq(users.id, userId)).get();
	if (!user || !(await verifyPassword(user.passwordHash, currentPassword))) {
		return failure('Je huidige wachtwoord klopt niet');
	}
	await storePassword(userId, newPassword);
	// Someone who knew the old password must not stay logged in elsewhere.
	invalidateAllSessionsOf(userId);
	return success();
}

/** Admin action: sets a temporary password and logs the user out everywhere. */
export async function resetPassword(userId: number): Promise<string> {
	const temporaryPassword = generateTemporaryPassword();
	await storePassword(userId, temporaryPassword);
	invalidateAllSessionsOf(userId);
	return temporaryPassword;
}

export function setAdminRole(actingUserId: number, userId: number, isAdmin: boolean): Result {
	if (actingUserId === userId && !isAdmin) {
		return failure('Je kunt je eigen beheerrechten niet intrekken');
	}
	db.update(users).set({ isAdmin }).where(eq(users.id, userId)).run();
	return success();
}

/** All accounts with their team in the given challenge (null when they have none). */
export function listUsersWithTeam(challengeId: number) {
	return db
		.select({
			id: users.id,
			name: users.name,
			email: users.email,
			isAdmin: users.isAdmin,
			teamId: teams.id,
			teamName: teams.name
		})
		.from(users)
		.leftJoin(
			teamMembers,
			and(eq(teamMembers.userId, users.id), eq(teamMembers.challengeId, challengeId))
		)
		.leftJoin(teams, eq(teams.id, teamMembers.teamId))
		.orderBy(asc(users.name))
		.all();
}

function findUserByEmail(email: string): User | undefined {
	return db.select().from(users).where(eq(users.email, email)).get();
}

async function storePassword(userId: number, password: string): Promise<void> {
	const passwordHash = await hashPassword(password);
	db.update(users).set({ passwordHash }).where(eq(users.id, userId)).run();
}

function normalizeEmail(email: string): string {
	return email.trim().toLowerCase();
}
