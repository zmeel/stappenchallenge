import { fail } from '@sveltejs/kit';
import { requireAdmin } from '#lib/server/auth/guards.ts';
import type { Challenge } from '#lib/server/db/schema.ts';
import {
	getActiveChallenge,
	startNewChallenge,
	updateActiveChallenge
} from '#lib/server/services/challenges.ts';
import { generateInviteCode, getInviteCode, setInviteCode } from '#lib/server/services/settings.ts';
import { addDays, todayIso } from '#lib/shared/dates.ts';
import {
	challengeSettingsSchema,
	errorFor,
	fieldErrors,
	formToObject,
	inviteCodeSchema,
	newChallengeSchema
} from '#lib/server/validation.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => {
	requireAdmin(locals);
	const challenge = getActiveChallenge();
	return {
		challenge,
		nextChallenge: suggestNextChallenge(challenge),
		inviteCode: getInviteCode(),
		registrationUrl: `${url.origin}/registreren`
	};
};

/** Sensible defaults for the "start new challenge" form. */
function suggestNextChallenge(current: Challenge) {
	const dayAfterCurrent = addDays(current.endDate, 1);
	const startDate = dayAfterCurrent > todayIso() ? dayAfterCurrent : todayIso();
	return {
		name: `Stappenchallenge ${startDate.slice(0, 4)}`,
		startDate,
		endDate: addDays(startDate, 27),
		maxTeamSize: current.maxTeamSize
	};
}

export const actions: Actions = {
	saveChallenge: async ({ locals, request }) => {
		requireAdmin(locals);
		const parsed = challengeSettingsSchema.safeParse(formToObject(await request.formData()));
		if (!parsed.success)
			return fail(400, { action: 'saveChallenge', errors: fieldErrors(parsed.error) });
		const result = updateActiveChallenge(parsed.data);
		if (!result.ok)
			return fail(400, { action: 'saveChallenge', errors: errorFor('form', result.error) });
		return { action: 'saveChallenge', saved: true };
	},
	startChallenge: async ({ locals, request }) => {
		requireAdmin(locals);
		const form = formToObject(await request.formData());
		const parsed = newChallengeSchema.safeParse(form);
		if (!parsed.success)
			return fail(400, {
				action: 'startChallenge',
				values: form,
				errors: fieldErrors(parsed.error)
			});
		const result = startNewChallenge(parsed.data);
		if (!result.ok)
			return fail(400, {
				action: 'startChallenge',
				values: form,
				errors: errorFor('form', result.error)
			});
		return { action: 'startChallenge', started: result.value.name };
	},
	saveInviteCode: async ({ locals, request }) => {
		requireAdmin(locals);
		const parsed = inviteCodeSchema.safeParse(formToObject(await request.formData()));
		if (!parsed.success)
			return fail(400, { action: 'saveInviteCode', errors: fieldErrors(parsed.error) });
		setInviteCode(parsed.data.inviteCode);
		return { action: 'saveInviteCode', saved: true };
	},
	newInviteCode: ({ locals }) => {
		requireAdmin(locals);
		setInviteCode(generateInviteCode());
		return { action: 'newInviteCode', saved: true };
	}
};
