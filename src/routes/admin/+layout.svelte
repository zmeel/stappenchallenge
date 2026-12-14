<script lang="ts">
	import { page } from '$app/state';
	import PageHeader from '$lib/components/PageHeader.svelte';

	let { children } = $props();

	const tabs = [
		{ href: '/admin', label: 'Instellingen' },
		{ href: '/admin/teams', label: 'Teams' },
		{ href: '/admin/deelnemers', label: 'Deelnemers' }
	];
</script>

<PageHeader title="Beheer" subtitle="Richt de challenge in en beheer teams en deelnemers." />

<nav aria-label="Beheer" class="mb-6 overflow-x-auto border-b border-stone-200">
	<ul class="flex gap-1">
		{#each tabs as tab (tab.href)}
			{@const active = page.url.pathname === tab.href}
			<li>
				<a
					href={tab.href}
					aria-current={active ? 'page' : undefined}
					class="-mb-px flex min-h-11 items-center border-b-2 px-4 text-sm font-semibold whitespace-nowrap {active
						? 'border-brand-600 text-brand-800'
						: 'border-transparent text-stone-500 hover:text-stone-800'}"
				>
					{tab.label}
				</a>
			</li>
		{/each}
	</ul>
</nav>

{@render children()}
