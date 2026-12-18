<script lang="ts">
	import { enhance } from '$app/forms';
	import Alert from '#lib/components/Alert.svelte';
	import AuthCard from '#lib/components/AuthCard.svelte';
	import FormField from '#lib/components/FormField.svelte';
	import { trackSubmitting } from '#lib/components/forms.ts';

	let { form } = $props();
	let submitting = $state(false);
</script>

<svelte:head><title>Inloggen · Stap</title></svelte:head>

<AuthCard title="Welkom terug" subtitle="Log in om je stappen bij te werken.">
	<form
		method="POST"
		class="space-y-5"
		use:enhance={trackSubmitting((busy) => (submitting = busy))}
	>
		{#if form?.errors?.form}
			<Alert tone="error">{form.errors.form}</Alert>
		{/if}
		<FormField
			label="E-mailadres"
			name="email"
			type="email"
			autocomplete="email"
			required
			value={form?.email ?? ''}
			error={form?.errors?.email}
		/>
		<FormField
			label="Wachtwoord"
			name="password"
			type="password"
			autocomplete="current-password"
			required
			error={form?.errors?.password}
		/>
		<button class="btn-primary w-full" disabled={submitting}>
			{submitting ? 'Bezig met inloggen…' : 'Inloggen'}
		</button>
	</form>
	<p class="mt-6 text-center text-sm text-stone-600">
		Nog geen account? <a
			href="/registreren"
			class="font-semibold text-brand-700 underline-offset-2 hover:underline"
		>
			Registreer je
		</a>
	</p>
	<p class="mt-2 text-center text-xs text-stone-500">
		Wachtwoord vergeten? Vraag de beheerder om een tijdelijk wachtwoord.
	</p>
</AuthCard>
