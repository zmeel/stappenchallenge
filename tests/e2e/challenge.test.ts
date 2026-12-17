import { expect, test, type Page } from '@playwright/test';

const PASSWORD = 'wandelen123';
let inviteCode = '';

function isoDaysAgo(days: number): string {
	const date = new Date(Date.now() - days * 86_400_000);
	return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(date);
}

async function register(page: Page, name: string, email: string, code?: string) {
	await page.goto('/registreren');
	await page.getByLabel('Naam').fill(name);
	await page.getByLabel('E-mailadres').fill(email);
	await page.getByLabel('Wachtwoord').fill(PASSWORD);
	if (code) await page.getByLabel('Uitnodigingscode').fill(code);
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

test.describe.serial('stappenchallenge', () => {
	test('first user becomes admin and sets up the challenge', async ({ page }) => {
		await register(page, 'Anna de Vries', 'anna@example.nl');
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
		await register(page, 'Bram', 'bram@example.nl', 'fout');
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
});
