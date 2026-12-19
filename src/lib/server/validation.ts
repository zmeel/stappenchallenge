import { z } from 'zod';
import { isIsoDate } from '#lib/shared/dates.ts';
import { MAX_STEPS_PER_DAY } from '#lib/shared/steps.ts';

const isoDate = z.string().refine(isIsoDate, 'Ongeldige datum');
const password = z.string().min(8, 'Je wachtwoord moet minstens 8 tekens hebben').max(200);

export const registerSchema = z.object({
	name: z.string().trim().min(2, 'Vul je naam in (minstens 2 tekens)').max(60, 'Naam is te lang'),
	email: z.email('Vul een geldig e-mailadres in').trim(),
	password,
	inviteCode: z.string().trim().max(40).default(''),
	adminSetupCode: z.string().trim().max(200).default('')
});

export const loginSchema = z.object({
	email: z.string().trim().min(1, 'Vul je e-mailadres in'),
	password: z.string().min(1, 'Vul je wachtwoord in')
});

export const changePasswordSchema = z.object({
	currentPassword: z.string().min(1, 'Vul je huidige wachtwoord in'),
	newPassword: password
});

export const teamNameSchema = z.object({
	name: z.string().trim().min(2, 'Minstens 2 tekens').max(40, 'Maximaal 40 tekens')
});

const endNotBeforeStart = {
	check: (value: { startDate: string; endDate: string }) => value.endDate >= value.startDate,
	issue: { message: 'De einddatum moet op of na de startdatum liggen', path: ['endDate'] }
};

const challengeFields = {
	name: z.string().trim().min(2, 'Minstens 2 tekens').max(60, 'Maximaal 60 tekens'),
	startDate: isoDate,
	endDate: isoDate,
	maxTeamSize: z.coerce.number().int().min(1, 'Minimaal 1').max(100, 'Maximaal 100')
};

export const newChallengeSchema = z
	.object(challengeFields)
	.refine(endNotBeforeStart.check, endNotBeforeStart.issue);

export const challengeSettingsSchema = z
	.object({ ...challengeFields, entryLocked: z.preprocess((value) => value === 'on', z.boolean()) })
	.refine(endNotBeforeStart.check, endNotBeforeStart.issue);

export const inviteCodeSchema = z.object({
	inviteCode: z.string().trim().min(8, 'Minstens 8 tekens').max(40, 'Maximaal 40 tekens')
});

export const stepChangesSchema = z.object({
	changes: z
		.array(
			z.object({
				date: isoDate,
				steps: z.number().int().min(0).max(MAX_STEPS_PER_DAY).nullable()
			})
		)
		.min(1)
		.max(400)
});

/** Turns FormData into a plain object for Zod. */
export function formToObject(formData: FormData): Record<string, string> {
	const entries = [...formData.entries()].filter(([, value]) => typeof value === 'string');
	return Object.fromEntries(entries) as Record<string, string>;
}

/** First error message per field, e.g. { email: 'Vul een geldig e-mailadres in' }. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
	const errors: Record<string, string> = {};
	for (const issue of error.issues) {
		const field = String(issue.path[0] ?? 'form');
		errors[field] ??= issue.message;
	}
	return errors;
}

/** A single error in the same shape as fieldErrors(), e.g. errorFor('form', 'Mislukt'). */
export function errorFor(field: string, message: string): Record<string, string> {
	return { [field]: message };
}
