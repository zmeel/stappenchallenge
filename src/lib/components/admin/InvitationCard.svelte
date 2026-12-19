<script lang="ts">
	import { enhance } from '$app/forms';
	import Alert from '#lib/components/Alert.svelte';
	import FormField from '#lib/components/FormField.svelte';

	type Props = { inviteCode: string; registrationUrl: string; saved: boolean; error?: string };
	let { inviteCode, registrationUrl, saved, error }: Props = $props();
	let copied = $state(false);

	async function copyInvitation() {
		const text = `Doe mee met de stappenchallenge! Registreer je via ${registrationUrl} met code ${inviteCode}`;
		try {
			await navigator.clipboard.writeText(text);
			copied = true;
			setTimeout(() => (copied = false), 2500);
		} catch {
			// The clipboard API needs HTTPS; without it let the user copy manually.
			window.prompt('Kopieer deze uitnodiging:', text);
		}
	}
</script>

<section class="card self-start" aria-labelledby="invite-title">
	<h2 id="invite-title" class="text-lg font-semibold">Deelnemers uitnodigen</h2>
	<p class="mt-2 text-sm text-stone-600">
		Deel de registratielink en de code. De code geldt voor alle challenges.
	</p>
	<dl class="mt-4 space-y-3 text-sm">
		<div>
			<dt class="text-stone-500">Link</dt>
			<dd class="font-medium break-all">{registrationUrl}</dd>
		</div>
		<div>
			<dt class="text-stone-500">Code</dt>
			<dd class="font-mono text-2xl font-bold tracking-widest">{inviteCode}</dd>
		</div>
	</dl>
	<div class="mt-5 flex flex-wrap gap-2">
		<button type="button" class="btn-primary" onclick={copyInvitation}>
			{copied ? 'Gekopieerd ✓' : 'Uitnodiging kopiëren'}
		</button>
		<form method="POST" action="?/newInviteCode" use:enhance>
			<button class="btn-secondary">Nieuwe code</button>
		</form>
	</div>
	<details class="mt-5 text-sm">
		<summary class="cursor-pointer font-medium text-stone-700">Zelf een code kiezen</summary>
		<form method="POST" action="?/saveInviteCode" class="mt-3 grid gap-3" use:enhance>
			<FormField
				label="Uitnodigingscode"
				name="inviteCode"
				required
				value={inviteCode}
				{error}
				hint="Minstens 8 tekens. Hoofdletters maken niet uit."
			/>
			<button class="btn-secondary justify-self-start">Code opslaan</button>
		</form>
	</details>
	{#if saved}<div class="mt-3"><Alert tone="success">Uitnodigingscode bijgewerkt.</Alert></div>{/if}
</section>
