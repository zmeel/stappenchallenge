import { expect, test, type Page } from '@playwright/test';

const PASSWORD = 'wandelen123';
// Matches STAP_ADMIN_SETUP_CODE in playwright.config.ts.
const ADMIN_SETUP_CODE = 'e2e-beheerderscode';
let inviteCode = '';
const cspViolations: string[] = [];

function isoDaysAgo(days: number): string {
	const date = new Date(Date.now() - days * 86_400_000);
	return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(date);
}

type Codes = { inviteCode?: string; adminSetupCode?: string };

async function register(page: Page, name: string, email: string, codes: Codes = {}) {
	await page.goto('/registreren');
	await page.getByLabel('Naam').fill(name);
	await page.getByLabel('E-mailadres').fill(email);
	await page.getByLabel('Wachtwoord').fill(PASSWORD);
	if (codes.inviteCode) await page.getByLabel('Uitnodigingscode').fill(codes.inviteCode);
	if (codes.adminSetupCode) await page.getByLabel('Beheerderscode').fill(codes.adminSetupCode);
	await page.getByRole('button', { name: 'Account aanmaken' }).click();
}

async function login(page: Page, email: string) {
	await page.goto('/inloggen');
	await page.getByLabel('E-mailadres').fill(email);
	await page.getByLabel('Wachtwoord').fill(PASSWORD);
	await page.getByRole('button', { name: 'Inloggen' }).click();
	await expect(page).toHaveURL('/');
}

async function joinTeam(page: Page, teamName: string) {
	await page.getByText(teamName, { exact: true }).click();
	await page.getByRole('button', { name: 'Aansluiten' }).click();
	await expect(page).toHaveURL(/\/stappen/);
}

async function changePassword(page: Page, newPassword: string) {
	await page.goto('/account');
	await page.getByLabel('Huidig wachtwoord').fill(PASSWORD);
	await page.getByLabel('Nieuw wachtwoord').fill(newPassword);
	await page.getByRole('button', { name: 'Wachtwoord opslaan' }).click();
	await expect(page.getByText('Je wachtwoord is gewijzigd.')).toBeVisible();
}

// The Content-Security-Policy must not block anything the app itself needs.
test.beforeEach(({ page }) => {
	page.on('console', (message) => {
		if (message.text().includes('Content Security Policy')) cspViolations.push(message.text());
	});
});

test.afterEach(() => {
	expect(cspViolations).toEqual([]);
});

test.describe.serial('stappenchallenge', () => {
	test('first user becomes admin and sets up the challenge', async ({ page }) => {
		await register(page, 'Anna de Vries', 'anna@example.nl', { adminSetupCode: 'fout-fout' });
		await expect(page.getByText('De beheerderscode klopt niet')).toBeVisible();
		await register(page, 'Anna de Vries', 'anna@example.nl', { adminSetupCode: ADMIN_SETUP_CODE });
		await expect(page).toHaveURL('/admin');
		const activeChallenge = page.locator('form[action="?/saveChallenge"]');
		await activeChallenge.getByLabel('Startdatum').fill(isoDaysAgo(10));
		await page.getByRole('button', { name: 'Challenge opslaan' }).click();
		await expect(page.getByText('Challenge opgeslagen.')).toBeVisible();
		inviteCode = (await page.locator('dd.font-mono').textContent())?.trim() ?? '';

		await page.getByRole('link', { name: 'Teams', exact: true }).click();
		await page.getByLabel('Aantal').fill('3');
		await page.getByRole('button', { name: 'Toevoegen' }).click();
		await expect(page.getByText('Toegevoegd: Team 1, Team 2, Team 3')).toBeVisible();

		await page.goto('/team-kiezen');
		await joinTeam(page, 'Team 1');
	});

	test('participant enters steps like in a spreadsheet', async ({ page }) => {
		await login(page, 'anna@example.nl');
		await page.goto('/stappen');

		const firstDay = page.locator(`input[data-date="${isoDaysAgo(10)}"]`);
		await firstDay.fill('8.500');
		await firstDay.press('Tab');
		await expect(page.locator(`input[data-date="${isoDaysAgo(9)}"]`)).toBeFocused();

		await page.locator(`input[data-date="${isoDaysAgo(9)}"]`).evaluate((input) => {
			const data = new DataTransfer();
			data.setData('text/plain', '1000\n2000\n3000');
			input.dispatchEvent(
				new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true })
			);
		});
		await expect(page.locator(`input[data-date="${isoDaysAgo(7)}"]`)).toHaveValue('3.000');

		const invalid = page.locator(`input[data-date="${isoDaysAgo(6)}"]`);
		await invalid.fill('veel');
		await invalid.blur();
		await expect(
			page.getByRole('alert').filter({ hasText: 'Vul een heel getal in' })
		).toBeVisible();

		await page.waitForTimeout(300);
		await page.reload();
		await expect(firstDay).toHaveValue('8.500');
		await expect(page.getByText('14.500').first()).toBeVisible();
	});

	test('second participant joins with invite code and renames the team', async ({ page }) => {
		await register(page, 'Bram', 'bram@example.nl', { inviteCode: 'fout' });
		await expect(page.getByText('De uitnodigingscode klopt niet')).toBeVisible();
		await page.getByLabel('Wachtwoord').fill(PASSWORD);
		await page.getByLabel('Uitnodigingscode').fill(inviteCode.toLowerCase());
		await page.getByRole('button', { name: 'Account aanmaken' }).click();
		await expect(page).toHaveURL('/team-kiezen');
		await joinTeam(page, 'Team 1');

		await page.goto('/');
		await page.getByRole('link', { name: 'Mijn team' }).first().click();
		await page.getByRole('button', { name: 'Naam wijzigen' }).click();
		await page.getByLabel('Nieuwe teamnaam').fill('Snelle Benen');
		await page.getByRole('button', { name: 'Opslaan' }).click();
		await expect(page.getByRole('heading', { name: 'Snelle Benen' })).toBeVisible();

		await page.goto('/klassement');
		await expect(page.getByText('Snelle Benen').first()).toBeVisible();
		await expect(page.getByText('14.500').first()).toBeVisible();
	});

	test('admin starts a new challenge and the old one moves to the archive', async ({ page }) => {
		await login(page, 'anna@example.nl');
		await page.goto('/admin');
		const activeChallenge = page.locator('form[action="?/saveChallenge"]');
		await activeChallenge.getByLabel('Einddatum').fill(isoDaysAgo(1));
		await page.getByRole('button', { name: 'Challenge opslaan' }).click();
		await expect(page.getByText('Challenge opgeslagen.')).toBeVisible();

		const newChallenge = page.locator('form[action="?/startChallenge"]');
		await newChallenge.getByLabel('Naam').fill('Stappenchallenge Lente');
		await newChallenge.getByLabel('Startdatum').fill(isoDaysAgo(0));
		page.once('dialog', (dialog) => dialog.accept());
		await page.getByRole('button', { name: 'Challenge starten' }).click();
		await expect(page.getByText('Stappenchallenge Lente is gestart')).toBeVisible();

		await page.goto('/stappen');
		await expect(page).toHaveURL('/team-kiezen');
		await expect(page.getByText('Er zijn nog geen teams')).toBeVisible();

		await page.goto('/klassement');
		await page.getByRole('link', { name: 'Eerdere challenges' }).click();
		await expect(page.getByText('Snelle Benen')).toBeVisible();
		await expect(page.getByText('14.500 stappen')).toBeVisible();
		await page.getByRole('link', { name: /Stappenchallenge \d{4}/ }).click();
		await expect(page.getByRole('heading', { name: /Stappenchallenge \d{4}/ })).toBeVisible();
		await expect(page.getByText('Eindstand')).toBeVisible();
	});

	test('logging out works and forms from other sites are refused', async ({ page }) => {
		await login(page, 'bram@example.nl');
		const crossSite = await page.request.post('/uitloggen', {
			headers: { origin: 'https://elders.example' },
			form: { a: '1' }
		});
		expect(crossSite.status()).toBe(403);
		expect(await crossSite.text()).toContain('Ontvangen van: https://elders.example');

		await page.goto('/account');
		await page.getByRole('button', { name: 'Uitloggen' }).click();
		await expect(page).toHaveURL('/inloggen');
	});

	test('participants cannot see admin data', async ({ page }) => {
		await login(page, 'bram@example.nl');
		for (const path of ['/admin', '/admin/deelnemers', '/admin/teams']) {
			const pageData = await page.request.get(`${path}/__data.json?x-sveltekit-invalidated=001`);
			expect(pageData.status()).toBe(403);
			expect(await pageData.text()).not.toContain('anna@example.nl');
			expect(await pageData.text()).not.toContain(inviteCode);
			expect((await page.request.get(path)).status()).toBe(403);
		}
	});

	test('pages are sent with security headers', async ({ page }) => {
		const response = await page.goto('/inloggen');
		const headers = response?.headers() ?? {};
		expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
		expect(headers['x-content-type-options']).toBe('nosniff');
		expect(headers['referrer-policy']).toBe('same-origin');
	});

	test('too many wrong passwords block the account for a while', async ({ page }) => {
		await page.goto('/inloggen');
		for (let attempt = 1; attempt <= 6; attempt++) {
			await page.getByLabel('E-mailadres').fill('anna@example.nl');
			await page.getByLabel('Wachtwoord').fill(`verkeerd${attempt}`);
			await page.getByRole('button', { name: 'Inloggen' }).click();
			const expected = attempt <= 5 ? 'E-mailadres of wachtwoord klopt niet' : 'Te veel pogingen';
			await expect(page.getByText(expected)).toBeVisible();
		}
		await page.getByLabel('Wachtwoord').fill(PASSWORD);
		await page.getByRole('button', { name: 'Inloggen' }).click();
		await expect(page.getByText('Te veel pogingen')).toBeVisible();
	});

	test('changing the password logs out other devices only', async ({ page, browser }) => {
		const otherDevice = await browser.newPage();
		await login(otherDevice, 'bram@example.nl');
		await login(page, 'bram@example.nl');
		await changePassword(page, 'nieuwwandelen456');
		await page.goto('/');
		await expect(page).toHaveURL('/');
		await otherDevice.goto('/');
		await expect(otherDevice).toHaveURL('/inloggen');
		await otherDevice.close();
	});
});
