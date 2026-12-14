export const MAX_STEPS_PER_DAY = 100_000;

export type ParsedSteps = { ok: true; steps: number | null } | { ok: false; error: string };

const numberFormatter = new Intl.NumberFormat('nl-NL');

/** 12345 → "12.345" */
export function formatSteps(steps: number): string {
	return numberFormatter.format(steps);
}

/**
 * Parses user input such as "12345", "12.345" or "12 345".
 * An empty string means "no entry" and returns steps = null.
 */
export function parseSteps(input: string): ParsedSteps {
	const cleaned = input.replace(/[\s.]/g, '');
	if (cleaned === '') return { ok: true, steps: null };
	if (!/^\d+$/.test(cleaned)) return { ok: false, error: 'Vul een heel getal in' };
	const steps = Number(cleaned);
	if (steps > MAX_STEPS_PER_DAY) {
		return { ok: false, error: `Maximaal ${formatSteps(MAX_STEPS_PER_DAY)} per dag` };
	}
	return { ok: true, steps };
}

/** Splits clipboard text from Excel/Sheets (rows and/or tab-separated columns) into cells. */
export function splitPastedValues(text: string): string[] {
	return text
		.trim()
		.split(/\r?\n|\t/)
		.map((value) => value.trim());
}
