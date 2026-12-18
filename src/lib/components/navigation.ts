import type { SessionUser } from '#lib/server/auth/session.ts';

export type NavItem = {
	href: string;
	label: string;
	icon: 'home' | 'grid' | 'trophy' | 'users' | 'settings';
};

export function navItemsFor(user: SessionUser): NavItem[] {
	const items: NavItem[] = [
		{ href: '/', label: 'Overzicht', icon: 'home' },
		{ href: '/stappen', label: 'Mijn stappen', icon: 'grid' },
		{ href: '/klassement', label: 'Klassement', icon: 'trophy' },
		{ href: myTeamHref(user), label: 'Mijn team', icon: 'users' }
	];
	if (user.isAdmin) items.push({ href: '/admin', label: 'Beheer', icon: 'settings' });
	return items;
}

export function isActive(href: string, pathname: string): boolean {
	if (href === '/') return pathname === '/';
	return pathname.startsWith(href);
}

function myTeamHref(user: SessionUser): string {
	return user.teamId === null ? '/team-kiezen' : `/teams/${user.teamId}`;
}
