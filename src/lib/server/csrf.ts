/**
 * Blocks form submissions from other websites (CSRF), like SvelteKit's built-in check,
 * but with a Dutch message that shows which address was expected. Behind a reverse
 * proxy a wrong ORIGIN in .env is the usual cause, and the default message hides that.
 */
const FORM_CONTENT_TYPES = [
	'application/x-www-form-urlencoded',
	'multipart/form-data',
	'text/plain'
];
const UNSAFE_METHODS = ['POST', 'PUT', 'PATCH', 'DELETE'];

export function isFormSubmission(request: Request): boolean {
	const contentType = request.headers.get('content-type') ?? '';
	const mediaType = contentType.split(';')[0].trim().toLowerCase();
	return UNSAFE_METHODS.includes(request.method) && FORM_CONTENT_TYPES.includes(mediaType);
}

/** A 403 response when a form comes from another origin than Stap's own; otherwise null. */
export function rejectCrossSiteForm(request: Request, ownOrigin: string): Response | null {
	if (!isFormSubmission(request)) return null;
	const requestOrigin = request.headers.get('origin');
	if (requestOrigin === ownOrigin) return null;
	const message = crossSiteMessage(requestOrigin ?? '(onbekend)', ownOrigin);
	console.warn(message);
	return new Response(message, {
		status: 403,
		headers: { 'content-type': 'text/plain; charset=utf-8' }
	});
}

function crossSiteMessage(requestOrigin: string, ownOrigin: string): string {
	return [
		'Formulier geweigerd: het kwam niet van Stap zelf.',
		`Stap verwacht: ${ownOrigin}`,
		`Ontvangen van: ${requestOrigin}`,
		'Open Stap via precies het verwachte adres, of pas ORIGIN aan in .env en start de container opnieuw.'
	].join('\n');
}
