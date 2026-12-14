<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';

	let { tone = 'info', children }: { tone?: 'info' | 'success' | 'error'; children: Snippet } =
		$props();

	const styles = {
		info: 'border-sky-200 bg-sky-50 text-sky-900',
		success: 'border-brand-200 bg-brand-50 text-brand-900',
		error: 'border-red-200 bg-red-50 text-red-900'
	};
</script>

<div
	class="flex items-start gap-3 rounded-xl border px-4 py-3 text-sm {styles[tone]}"
	role={tone === 'error' ? 'alert' : 'status'}
>
	<Icon name={tone === 'error' ? 'alert' : 'check'} size={18} class="mt-0.5 shrink-0" />
	<div>{@render children()}</div>
</div>
