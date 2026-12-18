<script lang="ts">
	import { enhance } from '$app/forms';
	import Alert from '#lib/components/Alert.svelte';
	import FormField from '#lib/components/FormField.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import { trackSubmitting } from '#lib/components/forms.ts';

	let { data, form } = $props();
	let submitting = $state(false);
</script>

<svelte:head><title>Mijn account · Stap</title></svelte:head>

<PageHeader title="Mijn account" />

<div class="grid max-w-3xl gap-6">
	<section class="card" aria-labelledby="profile-title">
		<h2 id="profile-title" class="text-lg font-semibold">Gegevens</h2>
		<dl class="mt-4 grid gap-3 text-sm sm:grid-cols-[10rem_1fr]">
			<dt class="text-stone-500">Naam</dt>
			<dd class="font-medium">{data.user?.name}</dd>
			<dt class="text-stone-500">E-mailadres</dt>
			<dd class="font-medium">{data.user?.email}</dd>
			<dt class="text-stone-500">Rol</dt>
			<dd class="font-medium">{data.user?.isAdmin ? 'Beheerder' : 'Deelnemer'}</dd>
		</dl>
	</section>

	<section class="card" aria-labelledby="password-title">
		<h2 id="password-title" class="text-lg font-semibold">Wachtwoord wijzigen</h2>
		<form
			method="POST"
			action="?/changePassword"
			class="mt-4 grid gap-4 sm:max-w-sm"
			use:enhance={trackSubmitting((busy) => (submitting = busy))}
		>
			{#if form?.passwordChanged}<Alert tone="success">Je wachtwoord is gewijzigd.</Alert>{/if}
			<FormField
				label="Huidig wachtwoord"
				name="currentPassword"
				type="password"
				autocomplete="current-password"
				required
				error={form?.errors?.currentPassword}
			/>
			<FormField
				label="Nieuw wachtwoord"
				name="newPassword"
				type="password"
				autocomplete="new-password"
				minlength={8}
				required
				error={form?.errors?.newPassword}
				hint="Minstens 8 tekens."
			/>
			<button class="btn-primary justify-self-start" disabled={submitting}>
				Wachtwoord opslaan
			</button>
		</form>
	</section>

	<form method="POST" action="/uitloggen">
		<button class="btn-secondary">Uitloggen</button>
	</form>
</div>
