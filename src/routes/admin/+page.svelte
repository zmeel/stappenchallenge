<script lang="ts">
	import ChallengeSettingsForm from '$lib/components/admin/ChallengeSettingsForm.svelte';
	import InvitationCard from '$lib/components/admin/InvitationCard.svelte';
	import NewChallengeForm from '$lib/components/admin/NewChallengeForm.svelte';

	let { data, form } = $props();

	function errorsOf(action: string): Record<string, string> {
		return (form?.action === action && 'errors' in form && form.errors) || {};
	}

	function succeeded(action: string): boolean {
		return form?.action === action && 'saved' in form;
	}
</script>

<svelte:head><title>Challenge · Beheer · Stap</title></svelte:head>

<div class="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
	<div class="grid gap-6">
		<ChallengeSettingsForm
			challenge={data.challenge}
			saved={succeeded('saveChallenge')}
			errors={errorsOf('saveChallenge')}
		/>
		<NewChallengeForm
			currentName={data.challenge.name}
			suggestion={data.nextChallenge}
			values={form?.action === 'startChallenge' && 'values' in form ? form.values : undefined}
			errors={errorsOf('startChallenge')}
			started={form?.action === 'startChallenge' && 'started' in form ? form.started : undefined}
		/>
	</div>
	<InvitationCard
		inviteCode={data.inviteCode}
		registrationUrl={data.registrationUrl}
		saved={succeeded('saveInviteCode') || succeeded('newInviteCode')}
		error={errorsOf('saveInviteCode').inviteCode}
	/>
</div>
