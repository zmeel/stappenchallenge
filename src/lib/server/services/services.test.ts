import { beforeEach, describe, expect, it, vi } from 'vitest';
import { addDays, todayIso } from '#lib/shared/dates.ts';
import { resetDatabase } from '../test-helpers';
import {
	getActiveChallenge,
	listArchivedChallenges,
	startNewChallenge,
	updateActiveChallenge
} from './challenges';
import { rankParticipants, rankTeams, recentChallengeDates } from './leaderboard';
import { getInviteCode } from './settings';
import { createSession, validateSession } from '../auth/session';
import { getStepsByDate, saveSteps } from './steps';
import {
	assignUserToTeam,
	createNextTeam,
	currentTeamIdOf,
	deleteTeam,
	joinTeam,
	renameTeam
} from './teams';
import {
	authenticate,
	changePassword,
	listUsersWithTeam,
	registerUser,
	type Registration
} from './users';

const today = todayIso();

function configureActiveChallenge(
	changes: Partial<Parameters<typeof updateActiveChallenge>[0]> = {}
) {
	const { id: _id, createdAt: _createdAt, ...current } = getActiveChallenge();
	const result = updateActiveChallenge({ ...current, ...changes });
	if (!result.ok) throw new Error(result.error);
}

// Matches STAP_ADMIN_SETUP_CODE in vite.config.ts.
const ADMIN_SETUP_CODE = 'test-beheerderscode';

function registration(name: string, codes: Partial<Registration> = {}): Registration {
	const email = `${name}@test.nl`;
	return { name, email, password: 'geheim123', inviteCode: '', adminSetupCode: '', ...codes };
}

async function register(name: string) {
	const codes = { inviteCode: getInviteCode(), adminSetupCode: ADMIN_SETUP_CODE };
	const result = await registerUser(registration(name, codes));
	if (!result.ok) throw new Error(result.error);
	return result.value;
}

beforeEach(() => {
	resetDatabase();
	configureActiveChallenge({
		startDate: addDays(today, -10),
		endDate: addDays(today, 10),
		maxTeamSize: 2
	});
});

describe('users', () => {
	it('makes the first user admin and requires a code for others', async () => {
		const first = await register('anna');
		expect(first.isAdmin).toBe(true);
		const second = await register('bram');
		expect(second.isAdmin).toBe(false);
		const rejected = await registerUser(registration('cor', { inviteCode: 'fout' }));
		expect(rejected.ok).toBe(false);
	});

	it('requires the admin setup code for the first user', async () => {
		const withoutCode = await registerUser(registration('anna'));
		expect(withoutCode).toEqual({ ok: false, error: 'De beheerderscode klopt niet' });
		const wrongCode = await registerUser(registration('anna', { adminSetupCode: 'fout-fout' }));
		expect(wrongCode.ok).toBe(false);
		const withCode = await registerUser(registration('anna', { adminSetupCode: ADMIN_SETUP_CODE }));
		expect(withCode.ok && withCode.value.isAdmin).toBe(true);
	});

	it('refuses the first user while no admin setup code is configured', async () => {
		vi.stubEnv('STAP_ADMIN_SETUP_CODE', '');
		const result = await registerUser(registration('anna', { adminSetupCode: '' }));
		vi.unstubAllEnvs();
		expect(result.ok).toBe(false);
		if (!result.ok) expect(result.error).toContain('STAP_ADMIN_SETUP_CODE');
	});

	it('logs out every session when the password changes', async () => {
		const anna = await register('anna');
		const { token } = createSession(anna.id);
		expect((await changePassword(anna.id, 'verkeerd', 'nieuwgeheim')).ok).toBe(false);
		expect(validateSession(token)).not.toBeNull();
		expect((await changePassword(anna.id, 'geheim123', 'nieuwgeheim')).ok).toBe(true);
		expect(validateSession(token)).toBeNull();
		expect(await authenticate('anna@test.nl', 'nieuwgeheim')).not.toBeNull();
	});

	it('authenticates with case-insensitive email', async () => {
		await register('anna');
		expect(await authenticate('ANNA@test.nl', 'geheim123')).not.toBeNull();
		expect(await authenticate('anna@test.nl', 'verkeerd')).toBeNull();
	});
});

describe('teams', () => {
	it('numbers new teams sequentially', () => {
		expect(createNextTeam().name).toBe('Team 1');
		expect(createNextTeam().name).toBe('Team 2');
	});

	it('enforces the maximum team size and single join', async () => {
		const team = createNextTeam();
		const [a, b, c] = [await register('a1'), await register('b1'), await register('c1')];
		expect(joinTeam(a.id, team.id).ok).toBe(true);
		expect(joinTeam(a.id, team.id).ok).toBe(false);
		expect(joinTeam(b.id, team.id).ok).toBe(true);
		expect(joinTeam(c.id, team.id)).toEqual({ ok: false, error: 'Dit team is al vol' });
	});

	it('lets only members rename, with unique names', async () => {
		const [team1, team2] = [createNextTeam(), createNextTeam()];
		const member = await register('lid');
		const outsider = await register('buiten');
		joinTeam(member.id, team1.id);
		expect(renameTeam(outsider.id, team1.id, 'Snelle Benen').ok).toBe(false);
		expect(renameTeam(member.id, team1.id, team2.name.toLowerCase()).ok).toBe(false);
		expect(renameTeam(member.id, team1.id, '  Snelle Benen ').ok).toBe(true);
	});

	it('lets the admin move and remove participants', async () => {
		const [team1, team2] = [createNextTeam(), createNextTeam()];
		const user = await register('lid');
		joinTeam(user.id, team1.id);
		expect(assignUserToTeam(user.id, team2.id).ok).toBe(true);
		expect(currentTeamIdOf(user.id)).toBe(team2.id);
		expect(deleteTeam(team2.id).ok).toBe(false);
		assignUserToTeam(user.id, null);
		expect(currentTeamIdOf(user.id)).toBeNull();
		expect(deleteTeam(team2.id).ok).toBe(true);
	});
});

describe('steps', () => {
	it('saves, updates and clears entries', async () => {
		const user = await register('loper');
		saveSteps(user.id, [{ date: today, steps: 5000 }]);
		saveSteps(user.id, [{ date: today, steps: 6000 }]);
		expect(getStepsByDate(user.id)).toEqual({ [today]: 6000 });
		saveSteps(user.id, [{ date: today, steps: null }]);
		expect(getStepsByDate(user.id)).toEqual({});
	});

	it('rejects future dates, dates outside the challenge and locked entry', async () => {
		const user = await register('loper');
		const [future, outside] = saveSteps(user.id, [
			{ date: addDays(today, 1), steps: 1 },
			{ date: addDays(today, -20), steps: 1 }
		]);
		expect(future.ok).toBe(false);
		expect(outside.ok).toBe(false);
		configureActiveChallenge({ entryLocked: true });
		expect(saveSteps(user.id, [{ date: today, steps: 1 }])[0].ok).toBe(false);
	});
});

describe('leaderboard', () => {
	it('ranks teams by total steps', async () => {
		const [team1, team2] = [createNextTeam(), createNextTeam()];
		const [a, b, c] = [await register('a'), await register('b'), await register('c')];
		joinTeam(a.id, team1.id);
		joinTeam(b.id, team1.id);
		joinTeam(c.id, team2.id);
		saveSteps(a.id, [
			{ date: today, steps: 3000 },
			{ date: addDays(today, -1), steps: 1000 }
		]);
		saveSteps(b.id, [{ date: today, steps: 2000 }]);
		saveSteps(c.id, [{ date: today, steps: 5000 }]);
		const standings = rankTeams(getActiveChallenge());
		expect(standings.map((team) => [team.name, team.totalSteps])).toEqual([
			['Team 1', 6000],
			['Team 2', 5000]
		]);
		expect(standings[0].averagePerMember).toBe(3000);
		expect(rankParticipants(getActiveChallenge())[0]).toMatchObject({
			name: 'c',
			totalSteps: 5000
		});
	});

	it('limits recent dates to the challenge period', () => {
		configureActiveChallenge({ startDate: addDays(today, -2), endDate: addDays(today, 10) });
		expect(recentChallengeDates(getActiveChallenge())).toEqual([
			addDays(today, -2),
			addDays(today, -1),
			today
		]);
	});
});

describe('challenges', () => {
	it('rejects overlapping periods and a new challenge that starts too early', () => {
		const first = getActiveChallenge();
		const tooEarly = startNewChallenge({
			name: 'Volgende',
			startDate: first.endDate,
			endDate: addDays(first.endDate, 30),
			maxTeamSize: 5
		});
		expect(tooEarly.ok).toBe(false);
		startNewChallenge({
			name: 'Volgende',
			startDate: addDays(first.endDate, 1),
			endDate: addDays(first.endDate, 30),
			maxTeamSize: 5
		});
		const overlapping = updateActiveChallenge({
			...getActiveChallenge(),
			startDate: first.endDate
		});
		expect(overlapping.ok).toBe(false);
	});

	it('archives the previous challenge with its teams and scores', async () => {
		const team = createNextTeam();
		const user = await register('loper');
		joinTeam(user.id, team.id);
		saveSteps(user.id, [{ date: today, steps: 7000 }]);
		const previous = getActiveChallenge();

		const result = startNewChallenge({
			name: 'Challenge 2',
			startDate: addDays(today, 11),
			endDate: addDays(today, 40),
			maxTeamSize: 4
		});
		expect(result.ok).toBe(true);

		expect(getActiveChallenge().name).toBe('Challenge 2');
		expect(listArchivedChallenges().map((challenge) => challenge.id)).toEqual([previous.id]);
		expect(listArchivedChallenges()[0].entryLocked).toBe(true);
		expect(rankTeams(previous)[0]).toMatchObject({ name: 'Team 1', totalSteps: 7000 });
		expect(rankTeams(getActiveChallenge())).toEqual([]);
		expect(currentTeamIdOf(user.id)).toBeNull();
		expect(createNextTeam().name).toBe('Team 1');
		expect(renameTeam(user.id, team.id, 'Oud team').ok).toBe(false);
		expect(listUsersWithTeam(previous.id)[0]).toMatchObject({ name: 'loper', teamName: 'Team 1' });
	});
});
