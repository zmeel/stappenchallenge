import { defineConfig } from '@playwright/test';

const PORT = 4173;

export default defineConfig({
	testDir: 'tests/e2e',
	fullyParallel: false,
	workers: 1,
	use: {
		baseURL: `http://localhost:${PORT}`,
		launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}
	},
	webServer: {
		command: `rm -f data/e2e.db* && npm run build && node build`,
		port: PORT,
		env: {
			DATABASE_PATH: './data/e2e.db',
			PORT: String(PORT),
			ORIGIN: `http://localhost:${PORT}`,
			STAP_ADMIN_SETUP_CODE: 'e2e-beheerderscode'
		},
		reuseExistingServer: false,
		timeout: 120_000
	}
});
