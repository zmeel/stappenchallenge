/**
 * Sends every login attempt to Notities, the user's notes app, as one line in a note.
 * Optional: without NOTITIES_URL and NOTITIES_API_TOKEN nothing is sent. Logging in never
 * waits for Notities or fails because of it.
 */

const NOTITIES_LOG_PATH = '/api/log';
const NOTITIES_TIMEOUT_MS = 5000;
const DEFAULT_LOG_NOTE = 'Inlogpogingen Stap';
// A very long "e-mail address" is probably a pasted password or junk.
const MAX_LOGGED_EMAIL_LENGTH = 80;
const EMPTY_EMAIL = '(leeg)';
const UNKNOWN_ADDRESS = 'onbekend adres';

export type LoginOutcome = 'gelukt' | 'mislukt';

export type NotitiesConfig = { url?: string; token?: string; note?: string };

/** Read from the environment, like DATABASE_PATH. */
export function notitiesConfigFromEnv(): NotitiesConfig {
	return {
		url: process.env.NOTITIES_URL,
		token: process.env.NOTITIES_API_TOKEN,
		note: process.env.NOTITIES_LOG_NOTE
	};
}

/** One line for the log, such as 'Stap · mislukt · jan@voorbeeld.nl · 192.168.1.20'. */
export function loginLogLine(outcome: LoginOutcome, email: string, address: string): string {
	let name = email.split(/\s+/).join(' ').trim() || EMPTY_EMAIL;
	if (name.length > MAX_LOGGED_EMAIL_LENGTH) {
		name = name.slice(0, MAX_LOGGED_EMAIL_LENGTH - 1) + '…';
	}
	return `Stap · ${outcome} · ${name} · ${address}`;
}

/** Posts the line to Notities when configured. Never throws: errors only go to the log. */
export async function sendLoginLine(
	line: string,
	config: NotitiesConfig = notitiesConfigFromEnv(),
	fetcher: typeof fetch = fetch
): Promise<void> {
	if (!config.url || !config.token) return;
	try {
		const response = await fetcher(config.url.replace(/\/+$/, '') + NOTITIES_LOG_PATH, {
			method: 'POST',
			headers: { Authorization: `Bearer ${config.token}`, 'Content-Type': 'application/json' },
			body: JSON.stringify({ note: config.note || DEFAULT_LOG_NOTE, text: line }),
			signal: AbortSignal.timeout(NOTITIES_TIMEOUT_MS)
		});
		if (!response.ok) console.warn(`Notities refused the login log line: ${response.status}`);
	} catch (error) {
		console.warn('Could not log the login attempt in Notities:', error);
	}
}

/** The visitor's address, or a placeholder when the proxy header is missing. */
export function clientAddressOf(getClientAddress: () => string): string {
	try {
		return getClientAddress();
	} catch {
		return UNKNOWN_ADDRESS;
	}
}

/** Sends the attempt without waiting for it, so the login answer is never delayed. */
export function recordLoginAttempt(outcome: LoginOutcome, email: string, address: string): void {
	void sendLoginLine(loginLogLine(outcome, email, address));
}
