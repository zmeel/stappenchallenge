<script lang="ts">
	import { enhance } from '$app/forms';
	import Alert from '$lib/components/Alert.svelte';

	let { data, form } = $props();

	function confirmReset(event: SubmitEvent, name: string) {
		if (!confirm(`Wachtwoord van ${name} resetten? ${name} wordt dan overal uitgelogd.`)) {
			event.preventDefault();
		}
	}
</script>

<svelte:head><title>Deelnemers · Beheer · Stap</title></svelte:head>

<section class="card overflow-hidden p-0 sm:p-0" aria-labelledby="users-title">
	<h2 id="users-title" class="border-b border-stone-200 px-5 py-4 text-lg font-semibold">
		Deelnemers <span class="font-normal text-stone-500">({data.users.length})</span>
		<span class="block text-sm font-normal text-stone-500">Teams van {data.challengeName}</span>
	</h2>
	<ul class="divide-y divide-stone-100">
		{#each data.users as user (user.id)}
			<li class="grid gap-4 px-5 py-4 lg:grid-cols-[1fr_auto] lg:items-center">
				<div class="min-w-0">
					<p class="font-semibold text-stone-900">
						{user.name}
						{#if user.isAdmin}<span
								class="ml-1 rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-800"
							>
								beheerder
							</span>{/if}
					</p>
					<p class="truncate text-sm text-stone-500">
						{user.email} · {user.teamName ?? 'geen team'}
					</p>
				</div>

				<div class="flex flex-wrap items-center gap-2">
					<form
						method="POST"
						action="?/moveTeam"
						class="flex gap-2"
						use:enhance={() =>
							async ({ update }) =>
								update({ reset: false })}
					>
						<input type="hidden" name="userId" value={user.id} />
						<label for="team-{user.id}" class="sr-only">Team van {user.name}</label>
						<select
							id="team-{user.id}"
							name="teamId"
							class="input w-auto min-w-36"
							value={user.teamId ?? ''}
						>
							<option value="">Geen team</option>
							{#each data.teams as team (team.id)}
								<option value={team.id}>{team.name} ({team.memberCount})</option>
							{/each}
						</select>
						<button class="btn-secondary">Verplaatsen</button>
					</form>
					<div class="flex flex-wrap gap-1">
						<form
							method="POST"
							action="?/resetPassword"
							use:enhance
							onsubmit={(event) => confirmReset(event, user.name)}
						>
							<input type="hidden" name="userId" value={user.id} />
							<button class="btn-ghost px-3">Wachtwoord resetten</button>
						</form>
						<form method="POST" action="?/toggleAdmin" use:enhance>
							<input type="hidden" name="userId" value={user.id} />
							<input type="hidden" name="makeAdmin" value={String(!user.isAdmin)} />
							<button class="btn-ghost px-3" disabled={user.id === data.user?.id}>
								{user.isAdmin ? 'Beheerrechten intrekken' : 'Maak beheerder'}
							</button>
						</form>
					</div>
				</div>

				{#if form?.userId === user.id}
					<div class="lg:col-span-2">
						{#if form.temporaryPassword}
							<Alert tone="success">
								Tijdelijk wachtwoord voor {user.name}:
								<code class="rounded bg-white px-1.5 py-0.5 font-mono text-base font-bold">
									{form.temporaryPassword}
								</code>. Geef dit door. Het wordt maar één keer getoond.
							</Alert>
						{:else if form.error}
							<Alert tone="error">{form.error}</Alert>
						{:else if form.message}
							<Alert tone="success">{form.message}</Alert>
						{/if}
					</div>
				{/if}
			</li>
		{/each}
	</ul>
</section>
