import { error } from '@sveltejs/kit';
import { saveSteps } from '#lib/server/services/steps.ts';
import { stepChangesSchema } from '#lib/server/validation.ts';
import type { RequestHandler } from './$types';

/** Saves one or more step entries for the logged-in participant (used by the step grid). */
export const POST: RequestHandler = async ({ locals, request }) => {
	if (!locals.user) error(401, 'Je bent niet ingelogd');
	if (locals.user.teamId === null) error(403, 'Sluit je eerst aan bij een team');
	const parsed = stepChangesSchema.safeParse(await request.json().catch(() => null));
	if (!parsed.success) error(400, 'Ongeldige invoer');
	return Response.json({ results: saveSteps(locals.user.id, parsed.data.changes) });
};
