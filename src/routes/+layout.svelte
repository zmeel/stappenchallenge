<script lang="ts">
	import '../app.css';
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import Logo from '#lib/components/Logo.svelte';
	import { isActive, navItemsFor } from '#lib/components/navigation.ts';

	let { data, children } = $props();
	let navItems = $derived(data.user ? navItemsFor(data.user) : []);
</script>

{#if data.user}
	<a
		href="#main"
		class="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 btn-primary"
	>
		Naar inhoud
	</a>
	<header class="sticky top-0 z-30 border-b border-stone-200 bg-white/90 backdrop-blur">
		<div class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
			<Logo />
			<nav aria-label="Hoofdmenu" class="hidden md:block">
				<ul class="flex gap-1">
					{#each navItems as item (item.href)}
						{@const active = isActive(item.href, page.url.pathname)}
						<li>
							<a
								href={item.href}
								aria-current={active ? 'page' : undefined}
								class="flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-medium {active
									? 'bg-brand-50 text-brand-800'
									: 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'}"
							>
								<Icon name={item.icon} size={18} />
								{item.label}
							</a>
						</li>
					{/each}
				</ul>
			</nav>
			<a
				href="/account"
				class="btn-ghost"
				aria-current={page.url.pathname === '/account' ? 'page' : undefined}
			>
				<Icon name="user" size={18} />
				<span class="max-w-32 truncate">{data.user.name}</span>
			</a>
		</div>
	</header>

	<main id="main" class="mx-auto max-w-6xl px-4 pt-6 pb-28 md:pb-12">
		{@render children()}
	</main>

	<nav
		aria-label="Hoofdmenu"
		class="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
	>
		<ul class="mx-auto grid max-w-md" style="grid-template-columns: repeat({navItems.length}, 1fr)">
			{#each navItems as item (item.href)}
				{@const active = isActive(item.href, page.url.pathname)}
				<li>
					<a
						href={item.href}
						aria-current={active ? 'page' : undefined}
						class="flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium {active
							? 'text-brand-700'
							: 'text-stone-500'}"
					>
						<Icon name={item.icon} size={22} />
						{item.label}
					</a>
				</li>
			{/each}
		</ul>
	</nav>
{:else}
	<main id="main" class="flex min-h-dvh items-center justify-center px-4 py-10">
		{@render children()}
	</main>
{/if}
