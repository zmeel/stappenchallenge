<script lang="ts">
	import { enhance } from '$app/forms';
	import Alert from '#lib/components/Alert.svelte';
	import AuthCard from '#lib/components/AuthCard.svelte';
	import FormField from '#lib/components/FormField.svelte';
	import { trackSubmitting } from '#lib/components/forms.ts';

	let { data, form } = $props();
	let submitting = $state(false);
</script>

<svelte:head><title>Registreren · Stap</title></svelte:head>

<AuthCard title="Doe mee met Stap" subtitle="Maak een account aan en sluit je aan bij een team.">
	<form
		method="POST"
		class="space-y-5"
		use:enhance={trackSubmitting((busy) => (submitting = busy), false)}
	>
		{#if data.isFirstUser && data.adminSetupConfigured}
			<Alert tone="info">
				Je bent de eerste gebruiker. Je account wordt <strong>beheerder</strong>, zodat je de
				challenge kunt inrichten. Vul de beheerderscode uit <code>.env</code> in.
			</Alert>
		{:else if data.isFirstUser}
			<Alert tone="error">
				Stap is nog niet ingericht. Zet <code>STAP_ADMIN_SETUP_CODE</code> (minstens 8 tekens) in
				<code>.env</code> en herstart de server.
			</Alert>
		{/if}
		{#if form?.errors?.form}
			<Alert tone="error">{form.errors.form}</Alert>
		{/if}
		<FormField
			label="Naam"
			name="name"
			autocomplete="name"
			required
			value={form?.values?.name ?? ''}
			error={form?.errors?.name}
			hint="Zo zien anderen je in het klassement."
		/>
		<FormField
			label="E-mailadres"
			name="email"
			type="email"
			autocomplete="email"
			required
			value={form?.values?.email ?? ''}
			error={form?.errors?.email}
		/>
		<FormField
			label="Wachtwoord"
			name="password"
			type="password"
			autocomplete="new-password"
			required
			minlength={8}
			error={form?.errors?.password}
			hint="Minstens 8 tekens."
		/>
		{#if data.isFirstUser}
			<FormField
				label="Beheerderscode"
				name="adminSetupCode"
				type="password"
				autocomplete="off"
				required
				error={form?.errors?.adminSetupCode}
				hint="De waarde van STAP_ADMIN_SETUP_CODE in .env."
			/>
		{:else}
			<FormField
				label="Uitnodigingscode"
				name="inviteCode"
				autocomplete="off"
				autocapitalize="characters"
				required
				value={form?.values?.inviteCode ?? ''}
				error={form?.errors?.inviteCode}
				hint="Deze code heb je van de organisator gekregen."
			/>
		{/if}
		<button class="btn-primary w-full" disabled={submitting}>
			{submitting ? 'Account aanmaken…' : 'Account aanmaken'}
		</button>
	</form>
	<p class="mt-6 text-center text-sm text-stone-600">
		Heb je al een account? <a
			href="/inloggen"
			class="font-semibold text-brand-700 underline-offset-2 hover:underline"
		>
			Log in
		</a>
	</p>
</AuthCard>
