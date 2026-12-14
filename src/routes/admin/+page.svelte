<script lang="ts">
	import { enhance } from '$app/forms';
	import Alert from '$lib/components/Alert.svelte';
	import FormField from '$lib/components/FormField.svelte';
	import { trackSubmitting } from '$lib/components/forms';

	let { data, form } = $props();
	let submitting = $state(false);
	let copied = $state(false);

	async function copyInvitation() {
		const text = `Doe mee met de stappenchallenge! Registreer je via ${data.registrationUrl} met code ${data.settings.inviteCode}`;
		try {
			await navigator.clipboard.writeText(text);
			copied = true;
		} catch {
			// The clipboard API needs HTTPS; on a plain-HTTP NAS let the user copy manually.
			window.prompt('Kopieer deze uitnodiging:', text);
		}
		setTimeout(() => (copied = false), 2500);
	}
</script>

<svelte:head><title>Instellingen · Beheer · Stap</title></svelte:head>

<div class="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
	<section class="card" aria-labelledby="settings-title">
		<h2 id="settings-title" class="text-lg font-semibold">Challenge</h2>
		<form
			method="POST"
			action="?/save"
			class="mt-5 grid gap-5"
			use:enhance={trackSubmitting((busy) => (submitting = busy), false)}
		>
			{#if form?.saved}<Alert tone="success">Instellingen opgeslagen.</Alert>{/if}
			<div class="grid gap-5 sm:grid-cols-2">
				<FormField
					label="Startdatum"
					name="startDate"
					type="date"
					required
					value={data.settings.startDate}
					error={form?.errors?.startDate}
				/>
				<FormField
					label="Einddatum"
					name="endDate"
					type="date"
					required
					value={data.settings.endDate}
					error={form?.errors?.endDate}
				/>
			</div>
			<FormField
				label="Max. deelnemers per team"
				name="maxTeamSize"
				type="number"
				min={1}
				max={100}
				required
				value={data.settings.maxTeamSize}
				error={form?.errors?.maxTeamSize}
				hint="Verlaag je dit, dan blijven bestaande leden in hun team."
			/>
			<FormField
				label="Uitnodigingscode"
				name="inviteCode"
				required
				value={data.settings.inviteCode}
				error={form?.errors?.inviteCode}
				hint="Nodig bij registratie. Hoofdletters maken niet uit."
			/>
			<label class="flex items-start gap-3 rounded-xl border border-stone-200 p-4">
				<input
					type="checkbox"
					name="entryLocked"
					checked={data.settings.entryLocked}
					class="mt-0.5 size-5 accent-brand-700"
				/>
				<span>
					<span class="block font-medium text-stone-900">Invoer vergrendelen</span>
					<span class="block text-sm text-stone-600">
						Deelnemers kunnen hun stappen dan niet meer wijzigen. Handig na afloop van de challenge.
					</span>
				</span>
			</label>
			<button class="btn-primary justify-self-start" disabled={submitting}>
				{submitting ? 'Opslaan…' : 'Instellingen opslaan'}
			</button>
		</form>
	</section>

	<section class="card self-start" aria-labelledby="invite-title">
		<h2 id="invite-title" class="text-lg font-semibold">Deelnemers uitnodigen</h2>
		<p class="mt-2 text-sm text-stone-600">Deel de registratielink en de code met deelnemers.</p>
		<dl class="mt-4 space-y-3 text-sm">
			<div>
				<dt class="text-stone-500">Link</dt>
				<dd class="font-medium break-all">{data.registrationUrl}</dd>
			</div>
			<div>
				<dt class="text-stone-500">Code</dt>
				<dd class="font-mono text-2xl font-bold tracking-widest">{data.settings.inviteCode}</dd>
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
	</section>
</div>
