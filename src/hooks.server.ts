import { AuthGatekeeper } from '$lib/server/auth/gatekeeper';
import { redirect, type Handle } from '@sveltejs/kit';

export const handle: Handle = async ({ event, resolve }) => {
	const { user } = await AuthGatekeeper.validateRequest(event);
	const pathname = event.url.pathname.toLowerCase();

	if (pathname === '/login' && user) {
		const redirectTo = event.url.searchParams.get('redirectTo');
		const targetPath =
			redirectTo && redirectTo.startsWith('/')
				? redirectTo
				: AuthGatekeeper.getRoleDefaultPath(user.role);
		throw redirect(302, targetPath);
	}

	AuthGatekeeper.enforceRoutePolicy(user, event.url);

	const response = await resolve(event);
	response.headers.set('X-Frame-Options', 'DENY');
	response.headers.set('X-Content-Type-Options', 'nosniff');
	response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

	if (event.url.pathname.startsWith('/_app/immutable/')) {
		response.headers.set('Cache-Control', 'public, max-age=31536000, immutable');
	}

	return response;
};

export const handleError = ({ error }: { error: unknown }) => {
	const rawMsg = error instanceof Error ? error.message : String(error || '');
	if (
		/content-length.*exceeds limit/i.test(rawMsg) ||
		/exceeds limit of/i.test(rawMsg) ||
		/payload too large/i.test(rawMsg)
	) {
		return {
			message: 'Ukuran file yang diunggah melebihi batas maksimum yang diizinkan (maksimal 10MB).'
		};
	}
	return {
		message: rawMsg || 'Terjadi kesalahan pada server.'
	};
};
