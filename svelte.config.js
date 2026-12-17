import adapter from '@sveltejs/adapter-node';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: vitePreprocess(),
	kit: {
		adapter: adapter(),
		// The same check runs in hooks.server.ts (src/lib/server/csrf.ts) with a clearer message.
		csrf: { trustedOrigins: ['*'] }
	}
};

export default config;
