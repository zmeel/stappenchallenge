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

async function joinTeam(page: Page, teamName: string) {
	await page.getByText(teamName, { exact: true }).click();
	await page.getByRole('button', { name: 'Aansluiten' }).click();
	await expect(page).toHaveURL(/\/stappen/);
}

test.describe.serial('stappenchallenge', () => {
	test('first user becomes admin and sets up the challenge', async ({ page }) => {
		await register(page, 'Anna de Vries', 'anna@example.nl');
		await expect(page).toHaveURL('/admin');
		await page.getByLabel('Startdatum').fill(isoDaysAgo(10));
		await page.getByRole('button', { name: 'Instellingen opslaan' }).click();
		await expect(page.getByText('Instellingen opgeslagen.')).toBeVisible();
		inviteCode = (await page.getByLabel('Uitnodigingscode').inputValue()).trim();

		await page.getByRole('link', { name: 'Teams', exact: true }).click();
		await page.getByLabel('Aantal').fill('3');
		await page.getByRole('button', { name: 'Toevoegen' }).click();
		await expect(page.getByText('Toegevoegd: Team 1, Team 2, Team 3')).toBeVisible();

		await page.goto('/team-kiezen');
		await joinTeam(page, 'Team 1');
	});

	test('participant enters steps like in a spreadsheet', async ({ page }) => {
		await page.goto('/inloggen');
		await page.getByLabel('E-mailadres').fill('anna@example.nl');
		await page.getByLabel('Wachtwoord').fill(PASSWORD);
		await page.getByRole('button', { name: 'Inloggen' }).click();
		await expect(page).toHaveURL('/');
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
});
