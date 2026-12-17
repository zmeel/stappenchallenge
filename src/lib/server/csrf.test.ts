import { describe, expect, it } from 'vitest';
import { rejectCrossSiteForm } from './csrf';

const OWN_ORIGIN = 'https://stap.example.nl';

function formPost(origin: string | null, contentType = 'application/x-www-form-urlencoded') {
	const headers: Record<string, string> = { 'content-type': contentType };
	if (origin) headers.origin = origin;
	return new Request(`${OWN_ORIGIN}/uitloggen`, { method: 'POST', headers, body: 'a=1' });
}

describe('rejectCrossSiteForm', () => {
	it('allows forms from Stap itself', () => {
		expect(rejectCrossSiteForm(formPost(OWN_ORIGIN), OWN_ORIGIN)).toBeNull();
	});

	it('rejects forms from another origin and explains both addresses', async () => {
		const response = rejectCrossSiteForm(formPost('http://stap.example.nl'), OWN_ORIGIN);
		expect(response?.status).toBe(403);
		const text = await response?.text();
		expect(text).toContain(`Stap verwacht: ${OWN_ORIGIN}`);
		expect(text).toContain('Ontvangen van: http://stap.example.nl');
	});

	it('rejects forms without an Origin header', () => {
		expect(
			rejectCrossSiteForm(formPost(null, 'multipart/form-data; boundary=x'), OWN_ORIGIN)?.status
		).toBe(403);
	});

	it('ignores JSON requests and GET requests', () => {
		expect(
			rejectCrossSiteForm(formPost('https://elders.nl', 'application/json'), OWN_ORIGIN)
		).toBeNull();
		const get = new Request(`${OWN_ORIGIN}/`, { headers: { origin: 'https://elders.nl' } });
		expect(rejectCrossSiteForm(get, OWN_ORIGIN)).toBeNull();
	});
});
