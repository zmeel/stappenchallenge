import { describe, expect, it, vi } from 'vitest';
import { clientAddressOf, loginLogLine, sendLoginLine } from './loginLog';

const config = { url: 'http://notities.test:8080/', token: 'test-token-for-notities-api' };

function okFetch() {
	return vi.fn(async () => new Response('{"note":1}', { status: 200 }));
}

describe('login log in Notities', () => {
	it('writes one short line without the password', () => {
		expect(loginLogLine('gelukt', 'jan@test.nl', '10.0.0.1')).toBe(
			'Stap · gelukt · jan@test.nl · 10.0.0.1'
		);
		expect(loginLogLine('mislukt', '  ', '10.0.0.1')).toBe('Stap · mislukt · (leeg) · 10.0.0.1');
		const long = loginLogLine('mislukt', 'a\nb' + 'x'.repeat(100), '10.0.0.1');
		expect(long).not.toContain('\n');
		expect(long).toMatch(/… · 10\.0\.0\.1$/);
	});

	it('posts the line with the token to /api/log', async () => {
		const fetcher = okFetch();
		await sendLoginLine('Stap · gelukt · jan@test.nl · 10.0.0.1', config, fetcher);
		const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
		expect(url).toBe('http://notities.test:8080/api/log');
		expect((init.headers as Record<string, string>).Authorization).toBe(`Bearer ${config.token}`);
		expect(JSON.parse(String(init.body))).toEqual({
			note: 'Inlogpogingen Stap',
			text: 'Stap · gelukt · jan@test.nl · 10.0.0.1'
		});
	});

	it('sends nothing without settings and never throws', async () => {
		const fetcher = okFetch();
		await sendLoginLine('x', {}, fetcher);
		expect(fetcher).not.toHaveBeenCalled();
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		const broken = vi.fn(async () => Promise.reject(new Error('no route to host')));
		await expect(sendLoginLine('x', config, broken)).resolves.toBeUndefined();
		expect(warn).toHaveBeenCalled();
		warn.mockRestore();
	});

	it('uses a placeholder when the address header is missing', () => {
		const missing = () => {
			throw new Error('Address header was requested but is absent');
		};
		expect(clientAddressOf(missing)).toBe('onbekend adres');
		expect(clientAddressOf(() => '10.0.0.1')).toBe('10.0.0.1');
	});
});
