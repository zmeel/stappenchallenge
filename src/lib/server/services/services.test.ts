import { beforeEach, describe, expect, it } from 'vitest';
import { addDays, todayIso } from '$lib/shared/dates';
import { resetDatabase } from '../test-helpers';
import { rankParticipants, rankTeams } from './leaderboard';
import { getSettings, updateSettings } from './settings';
import { getStepsByDate, saveSteps } from './steps';
import { assignUserToTeam, createNextTeam, deleteTeam, joinTeam, renameTeam } from './teams';
import { authenticate, registerUser } from './users';

const today = todayIso();

async function register(name: string) {
	const inviteCode = getSettings().inviteCode;
	const result = await registerUser({
		name,
		email: `${name}@test.nl`,
		password: 'geheim123',
		inviteCode
	});
	if (!result.ok) throw new Error(result.error);
	return result.value;
}

beforeEach(() => {
	resetDatabase();
	updateSettings({
		...getSettings(),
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
		const rejected = await registerUser({
			name: 'cor',
			email: 'cor@test.nl',
			password: 'geheim123',
			inviteCode: 'fout'
		});
		expect(rejected.ok).toBe(false);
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

	it('only deletes empty teams', async () => {
		const team = createNextTeam();
		const user = await register('lid');
		joinTeam(user.id, team.id);
		expect(deleteTeam(team.id).ok).toBe(false);
		assignUserToTeam(user.id, null);
		expect(deleteTeam(team.id).ok).toBe(true);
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
		updateSettings({ ...getSettings(), entryLocked: true });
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
		const standings = rankTeams();
		expect(standings.map((team) => [team.name, team.totalSteps])).toEqual([
			['Team 1', 6000],
			['Team 2', 5000]
		]);
		expect(standings[0].averagePerMember).toBe(3000);
		expect(rankParticipants()[0]).toMatchObject({ name: 'c', totalSteps: 5000 });
	});
});
